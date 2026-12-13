// Node's tls module (TLSSocket, tls.Server, tls.connect, checkServerIdentity, the CA functions), ported from Node v24.21.0
// lib/internal/tls/wrap.js, lib/tls.js and lib/internal/tls/common.js / secure-context.js (the parts a client and a
// plain server use). https://github.com/nodejs/node/tree/v24.21.0 — MIT license (Copyright Joyent, Inc. and other Node contributors).
//
// v2: copied from v1's lib/classes/tls.ts and moved onto lib/node/internal/net.ts (the same port of lib/net.js) and the
// natives of rt/tsn2_tls.h (`__tsn2_tls_*`, the same net/src/tls.rs sessions; byte blocks come through tlsTake / tlsBytes).
//
// Porting rules as in lib/classes/net.ts: logic, names and comments follow the original; constructs tsn cannot compile are
// rewritten, each marked `// tsn:`. TLSSocket extends the ported net.Socket.
//
// The `TLSWrap` class is not ported: it stands in for Node's C++ TLSWrap (src/crypto/crypto_tls.cc). It *is* the TCP
// handle (it extends net.ts's TCP and owns the descriptor) with a TLS session in between: ciphertext read from the
// descriptor is fed to a sans-IO rustls session (net/src/tls.rs through rt/tsn_tls.h), the plaintext goes to
// onStreamRead; writes are encrypted by the session and the ciphertext goes out through TCP's write queue. Node keeps the
// TCP handle as `_parent` and proxies connect / bind / getsockname / ... to it; here those are simply inherited.
//
// Rewrites that apply throughout:
//   - tsn: symbol-keyed fields (`this[kRes]`, `this[kConnectOptions]`, `socket[kErrorEmitted]`) are plain fields.
//   - tsn: sessions (getSession / setSession / 'session'), renegotiation, OCSP, PSK, keylog, trace, SNICallback /
//     addContext, ALPNCallback, client certificates (requestCert / cert+key on a client), pfx and ciphers lists are not
//     supported: options that ask for them stop with `__tsn2_unsupported`. Only TLSv1.2 and TLSv1.3 exist (rustls).
//   - tsn: a client offering "h2" next to other ALPN protocols drops "h2" (node:http2 is not implemented; see __createSecureContext).
//   - tsn: `debug(...)` calls are dropped.
import { EventEmitter } from "../events.ts";
import { codedError, codedTypeError } from "./errors.ts";
import { Buffer } from "../buffer.ts";
import { Socket, Server as NetServer, TCP, WriteWrap, ShutdownWrap, isIP, __onStreamRead, __streamBaseSetWritten } from "./net.ts";
import type { ServerOpts, NetConnectOptions } from "./net.ts";
import { env as processEnv, platform as processPlatform } from "../process.ts";

type Listener = (...args: any[]) => void;
type NodeError = Error & { code: string };
type NodeTypeError = TypeError & { code: string };
declare function __tsn2_tls_ctx(server: boolean, cert: string, key: string, ca: string, hasCa: boolean, alpn: string, minv: string, maxv: string): number;
declare function __tsn2_tls_last_error(): string;
declare function __tsn2_tls_new(ctx: number, name: string): number;
declare function __tsn2_tls_feed(id: number, data: Uint8Array | undefined, off: number, len: number): number;
declare function __tsn2_tls_take(id: number, which: number): number;
declare function __tsn2_tls_fetch(view: Uint8Array): void;
declare function __tsn2_tls_write(id: number, data: Uint8Array, off: number, len: number): number;
declare function __tsn2_tls_state(id: number): number;
declare function __tsn2_tls_info(id: number, what: number): string;
declare function __tsn2_tls_peer_cert(id: number, i: number): number;
declare function __tsn2_tls_close_notify(id: number): void;
declare function __tsn2_tls_free(id: number): void;
declare function __tsn2_tls_roots(which: number): string;
declare function __tsn2_tls_set_default(pems: string): number;
declare function __tsn2_tls_x509(der: Uint8Array): string;
declare function __tsn2_tls_pem_der(pem: string): number;
declare function __tsn2_fd_read_nb(fd: number, view: unknown, off: number, len: number): number;
declare function __tsn2_unsupported(what: string): never;

// a byte block the session hands out (its length from the native, then the bytes): rt/tsn2_tls.h __tsn2_tls_fetch
function tlsBytes(n: number): Buffer {
  const b = Buffer.allocUnsafe(n);
  __tsn2_tls_fetch(b);
  return b;
}
function tlsTake(id: number, which: number): Buffer {
  return tlsBytes(__tsn2_tls_take(id, which));
}
function tlsFeed(id: number, data: Uint8Array): number {
  return __tsn2_tls_feed(id, data, 0, data.length);
}
function tlsWrite(id: number, data: Uint8Array): number {
  return __tsn2_tls_write(id, data, 0, data.length);
}

const UV_EOF = -4095;
const EAGAIN = processPlatform === "darwin" ? 35 : 11;
const POLLIN = 1; // TSN2_IO_R (rt, as internal/net.ts)
const POLLOUT = 2; // TSN2_IO_W

// session state bits (rt/tsn_tls.h)
const ST_HANDSHAKING = 1;
const ST_PEER_CLOSED = 2;
const ST_ERROR = 4;

// ---------------------------------------------------------------------------------------------------------------
// internal/errors (the tls codes; messages identical to Node's)
// ---------------------------------------------------------------------------------------------------------------

// ConnResetException: message, code ECONNRESET (with the connect options' address fields for onConnectEnd)
export class TLSConnResetException extends Error {
  code: string = "ECONNRESET";
  path: string | undefined = undefined;
  host: string | undefined = undefined;
  port: number | undefined = undefined;
  localAddress: string | undefined = undefined;
  constructor(msg: string) {
    super(msg);
  }
}

// the certificate verification error (OpenSSL's text, the X509_V_ERR name as code): a plain Error in Node
export class TLSVerifyError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

export class ERR_TLS_CERT_ALTNAME_INVALID extends Error {
  code: string = "ERR_TLS_CERT_ALTNAME_INVALID";
  reason: string;
  host: string;
  cert: PeerCertificate;
  constructor(reason: string, host: string, cert: PeerCertificate) {
    super("Hostname/IP does not match certificate's altnames: " + reason);
    this.reason = reason;
    this.host = host;
    this.cert = cert;
  }
  toString(): string {
    return "Error [ERR_TLS_CERT_ALTNAME_INVALID]: " + this.message;
  }
}

// a fatal TLS error during or after the handshake (OpenSSL's codes for the alerts rustls reports)
export class TLSProtocolError extends Error {
  code: string;
  library: string = "SSL routines";
  reason: string;
  constructor(message: string, code: string, reason: string) {
    super(message);
    this.code = code;
    this.reason = reason;
  }
}

function ERR_TLS_HANDSHAKE_TIMEOUT(): NodeError {
  return codedError("ERR_TLS_HANDSHAKE_TIMEOUT", "TLS handshake timeout") as NodeError;
}
function ERR_TLS_SNI_FROM_SERVER(): NodeError {
  return codedError("ERR_TLS_SNI_FROM_SERVER", "Cannot issue SNI from a TLS server-side socket") as NodeError;
}
function ERR_INVALID_ARG_VALUE(name: string, value: string): NodeTypeError {
  return codedTypeError("ERR_INVALID_ARG_VALUE", `The argument '${name}' is invalid. Received '${value}'`) as NodeTypeError;
}

// rustls' error text → OpenSSL's code and reason (what Node's err.code / err.reason say)
function tlsProtocolError(text: string): TLSProtocolError {
  const alerts: string[][] = [
    ["BadCertificate", "ERR_SSL_SSLV3_ALERT_BAD_CERTIFICATE", "sslv3 alert bad certificate", "42"],
    ["UnknownCA", "ERR_SSL_TLSV1_ALERT_UNKNOWN_CA", "tlsv1 alert unknown ca", "48"],
    ["HandshakeFailure", "ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE", "sslv3 alert handshake failure", "40"],
    ["ProtocolVersion", "ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION", "tlsv1 alert protocol version", "70"],
    ["NoApplicationProtocol", "ERR_SSL_TLSV1_ALERT_NO_APPLICATION_PROTOCOL", "tlsv1 alert no application protocol", "120"],
    ["CertificateExpired", "ERR_SSL_SSLV3_ALERT_CERTIFICATE_EXPIRED", "sslv3 alert certificate expired", "45"],
    ["DecryptError", "ERR_SSL_TLSV1_ALERT_DECRYPT_ERROR", "tlsv1 alert decrypt error", "51"],
    ["InternalError", "ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR", "tlsv1 alert internal error", "80"],
  ];
  if (text.startsWith("received fatal alert: ")) {
    const name = text.slice("received fatal alert: ".length);
    for (const a of alerts) {
      if (a[0] === name) {
        // OpenSSL 3's error line as Node prints it: "<thread id>:error:<code>:SSL routines:ssl3_read_bytes:<reason>:<file>:<line>:
        // SSL alert number <n>\n" (code 0A000000 + 1000 + alert number). tsn: the thread id (different in every Node
        // process) is a fixed placeholder
        const hex = (0x0a000000 + 1000 + Number(a[3])).toString(16).toUpperCase().padStart(8, "0");
        return new TLSProtocolError(`00007F0000000000:error:${hex}:SSL routines:ssl3_read_bytes:${a[2]}:../deps/openssl/openssl/ssl/record/rec_layer_s3.c:918:SSL alert number ${a[3]}\n`, a[1], a[2]);
      }
    }
  }
  if (text.includes("peer is incompatible") || text.includes("no ALPN protocol") || text.includes("NoApplicationProtocol"))
    return new TLSProtocolError("SSL routines::no application protocol", "ERR_SSL_NO_APPLICATION_PROTOCOL", "no application protocol");
  if (text.includes("corrupt message") || text.includes("InvalidMessage") || text.includes("invalid content type"))
    return new TLSProtocolError("SSL routines::wrong version number", "ERR_SSL_WRONG_VERSION_NUMBER", "wrong version number");
  return new TLSProtocolError("SSL routines::" + text, "ERR_SSL_SSL_HANDSHAKE_FAILURE", text);
}

// ---------------------------------------------------------------------------------------------------------------
// certificates (internal/tls/common.js translatePeerCertificate, over the X.509 reader in net/src/tls.rs)
// ---------------------------------------------------------------------------------------------------------------

export interface Certificate {
  [name: string]: string | string[] | undefined;
}

export interface PeerCertificate {
  ca: boolean;
  raw: Buffer;
  subject: Certificate;
  issuer: Certificate;
  valid_from: string;
  valid_to: string;
  serialNumber: string;
  fingerprint: string;
  fingerprint256: string;
  fingerprint512: string;
  ext_key_usage?: string[];
  subjectaltname?: string;
  bits?: number;
  exponent?: string;
  modulus?: string;
  pubkey?: Buffer;
  asn1Curve?: string;
  nistCurve?: string;
}

export interface CipherNameAndProtocol {
  name: string;
  standardName: string;
  version: string;
}

function addName(obj: Certificate, k: string, v: string): void {
  const cur = obj[k];
  if (cur === undefined) obj[k] = v;
  else if (typeof cur === "string") obj[k] = [cur, v];
  else cur.push(v);
}

// the fields of a DER certificate, as getPeerCertificate() gives them; null when it does not parse
export function __x509Fields(der: Buffer): PeerCertificate | null {
  const text = __tsn2_tls_x509(der);
  if (text.length === 0) return null;
  const subject: Certificate = {};
  const issuer: Certificate = {};
  const f = new Map<string, string>();
  for (const line of text.split("\n")) {
    const p = line.split("\t");
    if (p[0] === "S") addName(subject, p[1], p[2]);
    else if (p[0] === "I") addName(issuer, p[1], p[2]);
    else f.set(p[0], p.slice(1).join("\t"));
  }
  const cert: PeerCertificate = {
    subject: subject,
    issuer: issuer,
    ca: f.get("ca") === "1",
    raw: der,
    valid_from: f.get("valid_from") ?? "",
    valid_to: f.get("valid_to") ?? "",
    serialNumber: f.get("serialNumber") ?? "",
    fingerprint: f.get("fingerprint") ?? "",
    fingerprint256: f.get("fingerprint256") ?? "",
    fingerprint512: f.get("fingerprint512") ?? "",
  };
  const san = f.get("subjectaltname");
  if (san !== undefined) cert.subjectaltname = san;
  const bits = f.get("bits");
  if (bits !== undefined) cert.bits = Number(bits);
  const exponent = f.get("exponent");
  if (exponent !== undefined) cert.exponent = exponent;
  const modulus = f.get("modulus");
  if (modulus !== undefined) cert.modulus = modulus;
  const curve = f.get("asn1Curve");
  if (curve !== undefined && curve.length > 0) cert.asn1Curve = curve;
  const nist = f.get("nistCurve");
  if (nist !== undefined && nist.length > 0) cert.nistCurve = nist;
  const pub = f.get("pubkey");
  if (pub !== undefined) cert.pubkey = Buffer.from(pub, "hex");
  const eku = f.get("ext_key_usage");
  if (eku !== undefined) cert.ext_key_usage = eku.split(",");
  return cert;
}

// ---------------------------------------------------------------------------------------------------------------
// SecureContext (internal/tls/secure-context.js: the options a client / plain server context takes)
// ---------------------------------------------------------------------------------------------------------------

export interface SecureContextOptions {
  ca?: string | Buffer | (string | Buffer)[];
  cert?: string | Buffer | (string | Buffer)[];
  key?: string | Buffer | (string | Buffer)[];
  minVersion?: string;
  maxVersion?: string;
  ALPNProtocols?: string[];
  passphrase?: string;
  pfx?: unknown;
  ciphers?: string;
  sigalgs?: string;
  crl?: unknown;
  secureProtocol?: string;
}

// tsn: Node's SecureContext wraps a native SSL_CTX; here the context id of net/src/tls.rs plus what sessions need
export class SecureContext {
  context: number;
  isServer: boolean;
  constructor(context: number, isServer: boolean) {
    this.context = context;
    this.isServer = isServer;
  }
}

function pemText(v: string | Buffer | (string | Buffer)[] | undefined): string {
  if (v === undefined) return "";
  if (typeof v === "string") return v;
  if (v instanceof Buffer) return v.toString("latin1");
  let out = "";
  for (const x of v) out += (typeof x === "string" ? x : x.toString("latin1")) + "\n";
  return out;
}

// createSecureContext(options) for a client (isServer false) or a server
export function __createSecureContext(options: SecureContextOptions, isServer: boolean, keepH2: boolean = false): SecureContext {
  if (options.pfx !== undefined) __tsn2_unsupported("tls: the pfx option");
  if (options.passphrase !== undefined) __tsn2_unsupported("tls: encrypted private keys (passphrase)");
  if (options.crl !== undefined) __tsn2_unsupported("tls: the crl option");
  if (!isServer && (options.cert !== undefined || options.key !== undefined)) __tsn2_unsupported("tls: client certificates (cert / key on a client)");
  const minv = options.minVersion ?? "";
  const maxv = options.maxVersion ?? "";
  for (const v of [minv, maxv]) {
    if (v !== "" && v !== "TLSv1.2" && v !== "TLSv1.3") {
      if (v === "TLSv1.1" || v === "TLSv1") __tsn2_unsupported("tls: protocol versions below TLSv1.2");
      throw codedTypeError("ERR_TLS_INVALID_PROTOCOL_VERSION", `${JSON.stringify(v)} is not a valid ${v === minv ? "minimum" : "maximum"} TLS protocol version`);
    }
  }
  // node:http2 is not implemented, so a client does not offer "h2" next to protocols it can speak: the server then picks one of those
  // (undici's default Agent offers ["http/1.1", "h2"] and would call http2.connect on h2). Offered alone, "h2" stays and fails as before.
  // If an h2-only server rejects the reduced offer with no_application_protocol, tls.connect retries once with keepH2=true.
  let protos = options.ALPNProtocols;
  if (!isServer && !keepH2 && protos && protos.includes("h2") && protos.some((p) => p !== "h2")) protos = protos.filter((p) => p !== "h2");
  const alpn = protos ? protos.join("\n") : "";
  const id = __tsn2_tls_ctx(isServer, pemText(options.cert), pemText(options.key), pemText(options.ca), options.ca !== undefined, alpn, minv, maxv);
  if (id === 0) {
    const e = __tsn2_tls_last_error();
    if (e === "cert") throw new Error("error:0480006C:PEM routines::no start line");
    if (e.startsWith("key")) throw new Error("error:1E08010C:DECODER routines::unsupported");
    throw new Error(e);
  }
  return new SecureContext(id, isServer);
}

// ---------------------------------------------------------------------------------------------------------------
// TLSWrap: the handle (stands in for Node's C++ TLSWrap; see the top of the file)
// ---------------------------------------------------------------------------------------------------------------

export class TLSWrap extends TCP {
  __ssl: number = 0;
  __ctx: SecureContext;
  __isServer: boolean;
  __servername: string = "";
  __started: boolean = false;
  __established: boolean = false;
  __errored: boolean = false;
  __eofSent: boolean = false;
  __transportEof: boolean = false;
  onhandshakedone: (() => void) | null = null;
  onerror: ((err: Error) => void) | null = null;
  // the net.Socket whose handle this took over (Node: TLSWrap._parentWrap); destroyed when this closes
  _parentWrap: Socket | null = null;

  constructor(ctx: SecureContext, isServer: boolean) {
    super(false, false);
    this.__ctx = ctx;
    this.__isServer = isServer;
    if (isServer) {
      this.__ssl = __tsn2_tls_new(ctx.context, "");
      this.__started = true;
    }
  }

  // take over a connected TCP handle's descriptor (tls_wrap.wrap(handle, ...)); the old handle is left inert
  __adopt(h: TCP): void {
    if (h.fd >= 0) {
      h.__setWatch(0);   // v2: the old handle's loop watcher goes away (it would call the old handle's __onPoll)
      this.fd = h.fd;
      h.fd = -1;
    }
    this.isPipe = h.isPipe;
    this.__refed = h.__refed;
  }

  setServername(name: string): void {
    this.__servername = name;
  }

  getServername(): string | false {
    if (this.__isServer) {
      if (this.__ssl === 0) return false;
      const s = __tsn2_tls_info(this.__ssl, 6);
      return s.length > 0 ? s : false;
    }
    return this.__servername.length > 0 ? this.__servername : false;
  }

  // TLSWrap::Start: the client sends its ClientHello
  start(): void {
    if (this.__started) return;
    this.__started = true;
    this.__ssl = __tsn2_tls_new(this.__ctx.context, this.__servername.length > 0 ? this.__servername : "localhost");
    this.__cycle();
    this.__update();
  }

  // data the parent stream had already read (initRead)
  receive(buf: Buffer): void {
    if (this.__ssl === 0 || this.__errored) return;
    if (tlsFeed(this.__ssl, buf) < 0) this.__fail();
    this.__cycle();
  }

  __update(): void {
    if (this.fd < 0 || this.__closed) return;
    let ev = 0;
    if (this.__connectReq !== null) ev |= POLLOUT;
    else {
      // the handshake reads regardless of the stream's reading state (TLSWrap::Start starts the parent's reads)
      if ((this.reading || (this.__started && !this.__established)) && !this.__transportEof && !this.__errored) ev |= POLLIN;
      if (this.__wq.length > 0 || this.__shutdownReq !== null) ev |= POLLOUT;
    }
    this.__setWatch(ev);
  }

  __onPoll(): void {
    if (this.fd < 0 || this.__closed) return;
    if (this.__connectReq !== null) {
      this.__checkConnect();
      return;
    }
    if (this.__wq.length > 0) this.__flush();
    else if (this.__shutdownReq !== null) this.__afterWrites();
    if ((this.reading || (this.__started && !this.__established)) && !this.__closed && !this.__transportEof) this.__readOnce();
    this.__update();
  }

  __readOnce(): void {
    const buf = Buffer.allocUnsafe(65536);
    const n = __tsn2_fd_read_nb(this.fd, buf, 0, 65536);
    if (n > 0) {
      const chunk = buf.subarray(0, n);
      this.bytesRead += chunk.length;
      if (this.__ssl !== 0 && !this.__errored && tlsFeed(this.__ssl, chunk) < 0) this.__fail();
      this.__cycle();
      return;
    }
    const e = -n;
    if (e === EAGAIN) return;
    if (e === 0) {
      this.__transportEof = true;
      if (this.__ssl !== 0 && !this.__errored && __tsn2_tls_feed(this.__ssl, undefined, 0, 0) < 0) this.__fail();
      this.__cycle();
      this.__update();
      return;
    }
    this.reading = false;
    this.__update();
    __onStreamRead(this, -e, null);
  }

  // a fatal session error: send the alert, then report (TLSWrap's onerror → TLSSocket's onerror)
  __fail(): void {
    if (this.__errored) return;
    this.__errored = true;
    this.__sendCipher();
    const err = tlsProtocolError(__tsn2_tls_info(this.__ssl, 7));
    if (this.onerror) this.onerror(err);
  }

  __sendCipher(): void {
    if (this.__ssl === 0 || this.fd < 0 || this.__closed) return;
    const c = tlsTake(this.__ssl, 1);
    if (c.length === 0) return;
    const req = new WriteWrap();
    super.writeBuffer(req, c);
  }

  // after every input: send what the session wants to send, report the handshake's end, deliver plaintext and EOF
  __cycle(): void {
    if (this.__ssl === 0 || this.__closed) return;
    if (this.__errored) {
      this.__sendCipher();
      return;
    }
    const st = __tsn2_tls_state(this.__ssl);
    // the handshake's end is reported before the last flight goes out, as OpenSSL's info callback does in Node: a client
    // that destroys the socket on a verification error never sends its Finished (the server sees a hang-up)
    if (!this.__established && (st & ST_HANDSHAKING) === 0 && (st & ST_ERROR) === 0) {
      this.__established = true;
      if (this.onhandshakedone) this.onhandshakedone();
      if (this.__closed || this.__ssl === 0) return;
    }
    this.__sendCipher();
    const plain = tlsTake(this.__ssl, 0);
    if (plain.length > 0) {
      __onStreamRead(this, plain.length, plain);
      if (this.__closed || this.__ssl === 0) return;
    }
    if (!this.__eofSent && ((st & ST_PEER_CLOSED) !== 0 || this.__transportEof)) {
      this.__eofSent = true;
      this.reading = false;
      this.__update();
      __onStreamRead(this, UV_EOF, null);
    }
  }

  writeBuffer(req: WriteWrap, data: Buffer): number {
    if (this.__ssl === 0) {
      // tsn: writes before start() (Node's TLSWrap buffers them as pending clear text): start the session's buffer now
      if (this.__isServer) return super.writeBuffer(req, Buffer.alloc(0));
      this.__ssl = __tsn2_tls_new(this.__ctx.context, this.__servername.length > 0 ? this.__servername : "localhost");
    }
    if (tlsWrite(this.__ssl, data) < 0) {
      __streamBaseSetWritten(data.length, false);
      return -32; // EPIPE
    }
    const c = this.__started ? tlsTake(this.__ssl, 1) : Buffer.alloc(0);
    const r = super.writeBuffer(req, c);
    // A TLSWrap write always completes asynchronously in Node (TLSWrap::EncOut: when the parent wrote synchronously the
    // completion is a SetImmediate), so socket.write() keeps the chunk counted in writableLength until then
    if (r === 0) {
      const queued = this.__wq.length > 0 && this.__wq[this.__wq.length - 1].req === req;
      if (!queued) {
        // TLSWrap::EncOut's SetImmediate (v1 used setTimeout 0 here; v2 has setImmediate)
        setImmediate(() => {
          if (req.oncomplete) req.oncomplete(req, 0);
        });
      }
    }
    __streamBaseSetWritten(data.length, r === 0);
    return r;
  }

  // TLSWrap::DoShutdown: close_notify, then the parent's shutdown
  shutdown(req: ShutdownWrap): number {
    if (this.__ssl !== 0 && !this.__errored) {
      __tsn2_tls_close_notify(this.__ssl);
      this.__sendCipher();
    }
    return super.shutdown(req);
  }

  close(cb?: () => void): void {
    if (this.__closed) return;
    const parent = this._parentWrap;
    this._parentWrap = null;
    super.close(() => {
      // destroySSL
      if (this.__ssl !== 0) {
        __tsn2_tls_free(this.__ssl);
        this.__ssl = 0;
      }
      if (parent !== null && !parent.destroyed) {
        parent.once("close", (...a: unknown[]) => {
          if (cb) cb();
        });
        parent.destroy();
        return;
      }
      if (cb) cb();
    });
  }

  getALPNNegotiatedProtocol(): string | false {
    if (this.__ssl === 0) return false;
    const a = __tsn2_tls_info(this.__ssl, 0);
    return a.length > 0 ? a : false;
  }

  getProtocol(): string | null {
    if (this.__ssl === 0 || !this.__established) return null;
    return __tsn2_tls_info(this.__ssl, 1);
  }

  getCipher(): CipherNameAndProtocol | undefined {
    if (this.__ssl === 0 || !this.__established) return undefined;
    return { name: __tsn2_tls_info(this.__ssl, 2), standardName: __tsn2_tls_info(this.__ssl, 3), version: __tsn2_tls_info(this.__ssl, 1) };
  }

  verifyError(): TLSVerifyError | null {
    if (this.__ssl === 0) return null;
    const code = __tsn2_tls_info(this.__ssl, 4);
    if (code.length === 0) return null;
    let msg = __tsn2_tls_info(this.__ssl, 5);
    // Node 24 (src/crypto/crypto_common.cc): issuer errors get a hint unless --use-system-ca is on
    // (checked against v24.21.0: DEPTH_ZERO_SELF_SIGNED_CERT and UNABLE_TO_VERIFY_LEAF_SIGNATURE have it,
    // UNABLE_TO_GET_ISSUER_CERT_LOCALLY and SELF_SIGNED_CERT_IN_CHAIN do not)
    if (code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" || code === "DEPTH_ZERO_SELF_SIGNED_CERT")
      msg += "; if the root CA is installed locally, try running Node.js with --use-system-ca";
    return new TLSVerifyError(msg, code);
  }

  getPeerCertificateRaw(i: number): Buffer {
    if (this.__ssl === 0) return Buffer.alloc(0);
    return tlsBytes(__tsn2_tls_peer_cert(this.__ssl, i));
  }
}

// ---------------------------------------------------------------------------------------------------------------
// TLSSocket
// ---------------------------------------------------------------------------------------------------------------

// the options TLSSocket takes (@types/node's TLSSocketOptions subset, plus the internal ones tls.connect / Server pass)
export interface TLSSocketOptions extends SecureContextOptions {
  isServer?: boolean;
  server?: tls_Server;
  secureContext?: SecureContext;
  requestCert?: boolean;
  rejectUnauthorized?: boolean;
  session?: Buffer;
  requestOCSP?: boolean;
  SNICallback?: unknown;
  ALPNCallback?: unknown;
  pskCallback?: unknown;
  enableTrace?: boolean;
  handshakeTimeout?: number;
  pauseOnConnect?: boolean;
  allowHalfOpen?: boolean;
  highWaterMark?: number;
  noDelay?: boolean;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  pipe?: boolean;
}

// tls.connect's options (ConnectionOptions)
export interface ConnectionOptions extends TLSSocketOptions {
  host?: string;
  port?: number;
  path?: string;
  socket?: Socket;
  servername?: string;
  checkServerIdentity?: (hostname: string, cert: PeerCertificate) => Error | undefined;
  minDHSize?: number;
  timeout?: number;
  localAddress?: string;
  localPort?: number;
  family?: number;
  autoSelectFamily?: boolean;
  autoSelectFamilyAttemptTimeout?: number;
}

export class TLSSocket extends Socket {
  _tlsOptions: TLSSocketOptions;
  _secureEstablished: boolean = false;
  _securePending: boolean = false;
  _newSessionPending: boolean = false;
  _controlReleased: boolean = false;
  secureConnecting: boolean = true;
  servername: string | false | null = null;
  alpnProtocol: string | false | null = null;
  authorized: boolean = false;
  authorizationError: string | null = null;
  encrypted: boolean = true;
  ssl: TLSWrap | null = null;
  _requestCert: boolean = false;
  _rejectUnauthorized: boolean = false;
  __kRes: TLSWrap | null = null;
  __kConnectOptions: ConnectionOptions | null = null;
  __h2FallbackCo: NetConnectOptions | null = null;
  __kErrorEmitted: boolean = false;
  __kIsVerified: boolean = false;
  __tlsErrorListener: Listener;
  __onConnectEnd: Listener;

  constructor(socket?: Socket | null, opts?: TLSSocketOptions) {
    const tlsOptions: TLSSocketOptions = { ...opts };
    // tsn: _wrapHandle runs before net.Socket's constructor in the original; here it builds the handle first and the
    //      rest of _wrapHandle (kRes, listeners) runs after super()
    let wrap: Socket | null = null;
    if (socket) {
      if (socket._handle) {
        // 1. connected socket
        wrap = socket;
      } else {
        // tsn: JSStreamSocket (wrapping a socket without a native handle) is not supported
        __tsn2_unsupported("tls: wrapping a socket that has no handle (JSStreamSocket)");
      }
    }
    if (tlsOptions.SNICallback !== undefined && tlsOptions.SNICallback !== null) __tsn2_unsupported("tls: SNICallback");
    if (tlsOptions.ALPNCallback !== undefined && tlsOptions.ALPNCallback !== null) __tsn2_unsupported("tls: ALPNCallback");
    if (tlsOptions.pskCallback !== undefined && tlsOptions.pskCallback !== null) __tsn2_unsupported("tls: pskCallback");
    if (tlsOptions.requestOCSP) __tsn2_unsupported("tls: requestOCSP");
    if (tlsOptions.isServer && tlsOptions.requestCert) __tsn2_unsupported("tls: requestCert (client certificates)");
    const handle = TLSSocket.__wrapHandle(tlsOptions, wrap);

    super({
      handle: handle,
      allowHalfOpen: socket ? socket.allowHalfOpen : tlsOptions.allowHalfOpen,
      pauseOnCreate: tlsOptions.pauseOnConnect,
      manualStart: true,
      highWaterMark: tlsOptions.highWaterMark,
      noDelay: tlsOptions.noDelay,
      keepAlive: tlsOptions.keepAlive,
      keepAliveInitialDelay: tlsOptions.keepAliveInitialDelay,
    });

    this._tlsOptions = tlsOptions;
    this.__tlsErrorListener = (...a: unknown[]) => {
      this._tlsError(a[0] as Error);
    };
    this.__onConnectEnd = (...a: unknown[]) => onConnectEnd(this);
    this.__afterWrapHandle(handle, wrap);

    // Proxy for API compatibility
    this.ssl = handle; // C++ TLSWrap object

    this.on("error", this.__tlsErrorListener);

    this._init(socket ?? null, wrap);

    // Read on next tick so the caller has a chance to setup listeners
    process.nextTick(() => initRead(this, socket ?? null));
  }

  // TLSSocket.prototype._wrapHandle, the part before the socket exists: the TLSWrap over a new TCP handle (tls.connect)
  // or over the given socket's handle
  static __wrapHandle(options: TLSSocketOptions, wrap: Socket | null): TLSWrap {
    // Wrap socket's handle
    const context = options.secureContext ?? __createSecureContext(options, !!options.isServer);
    const res = new TLSWrap(context, !!options.isServer);
    if (wrap !== null) {
      const h = wrap._handle as TCP;
      res.__adopt(h);
      res.reading = h.reading;
      res._parentWrap = wrap;
      // tsn: the descriptor's watch moved to this handle: a server session reads the ClientHello right away
      res.__update();
    }
    return res;
  }

  __afterWrapHandle(res: TLSWrap, wrap: Socket | null): void {
    this.__kRes = res;
    // Guard against adding multiple listeners, as this method may be called
    // repeatedly on the same socket by reinitializeHandle
    // tsn: onSocketCloseDestroySSL — the session is freed when the handle closes (TLSWrap.close)
    if (wrap) {
      wrap.on("close", (...a: unknown[]) => {
        this.destroy();
      });
    }
  }

  // TLSSocket.prototype[kReinitializeHandle]: a new attempt of a multi-address connect gets a new TLSWrap
  __kReinitializeHandle(handle: TCP): void {
    const old = this._handle as TLSWrap | null;
    const servername = old !== null ? old.__servername : "";
    const ctx = old !== null ? old.__ctx : __createSecureContext(this._tlsOptions, false);
    const res = new TLSWrap(ctx, false);
    this.__afterWrapHandle(res, null);
    this.ssl = res;
    super.__kReinitializeHandle(res);
    this._init(null, null);
    if (servername.length > 0) res.setServername(servername);
  }

  // Fallback when "h2" was dropped from a multi-protocol ALPN offer and an h2-only server replied no_application_protocol.
  __retryWithH2(co: NetConnectOptions): void {
    const opts = this.__kConnectOptions;
    if (!opts) return;
    const old = this._handle as TLSWrap | null;
    const servername = old !== null ? old.__servername : "";
    if (old !== null) {
      old.onerror = null;
      old.onhandshakedone = null;
      old.owner = null;
    }
    const ctx = __createSecureContext(opts, false, true);
    const res = new TLSWrap(ctx, false);
    this.__afterWrapHandle(res, null);
    this.ssl = res;
    super.__kReinitializeHandle(res);
    this._init(null, null);
    if (servername.length > 0) res.setServername(servername);
    this.connect(co, () => this._start());
    process.nextTick(() => initRead(this, null));
  }

  // Constructor guts, arbitrarily factored out.
  _init(socket: Socket | null, wrap: Socket | null): void {
    const options = this._tlsOptions;
    const ssl = this._handle as TLSWrap;
    this.server = options.server ?? null;

    // Clients (!isServer) always request a cert, servers request a client cert
    // only on explicit configuration.
    const requestCert = !!options.requestCert || !options.isServer;
    const rejectUnauthorized = !!options.rejectUnauthorized;

    this._requestCert = requestCert;
    this._rejectUnauthorized = rejectUnauthorized;

    if (options.isServer) {
      ssl.onhandshakedone = () => {
        // `newSession` callback wasn't called yet
        if (this._newSessionPending) {
          this._securePending = true;
          return;
        }
        this._finishInit();
      };
    } else {
      ssl.onhandshakedone = () => {
        this._finishInit();
      };
    }

    ssl.onerror = (err: Error) => onerror(this, err);

    if (options.handshakeTimeout !== undefined && options.handshakeTimeout > 0)
      this.setTimeout(options.handshakeTimeout, () => this._handleTimeout());

    if (socket !== null) {
      this._parent = socket;

      // To prevent assertion in afterConnect() and properly kick off readStart
      this.connecting = socket.connecting || !socket._handle;
      socket.once("connect", (...a: unknown[]) => {
        this.connecting = false;
        this.emit("connect");
      });
    }

    // Assume `tls.connect()`
    if (wrap) {
      wrap.on("error", (...a: unknown[]) => this._emitTLSError(a[0] as Error));
    } else if (socket === null && this.__kConnectOptions === null) {
      this.connecting = true;
    }
  }

  _handleTimeout(): void {
    this._emitTLSError(ERR_TLS_HANDSHAKE_TIMEOUT());
  }

  _emitTLSError(err: Error): void {
    const e = this._tlsError(err);
    if (e)
      this.emit("error", e);
  }

  _tlsError(err: Error): Error | null {
    this.emit("_tlsError", err);
    if (this._controlReleased)
      return err;
    return null;
  }

  _releaseControl(): boolean {
    if (this._controlReleased)
      return false;
    this._controlReleased = true;
    this.removeListener("error", this.__tlsErrorListener);
    return true;
  }

  _finishInit(): void {
    // Guard against getting onhandshakedone() after .destroy().
    if (!this._handle)
      return;

    const h = this._handle as TLSWrap;
    this.alpnProtocol = h.getALPNNegotiatedProtocol();
    // The servername could be set by TLSWrap::SelectSNIContextCallback().
    if (this.servername === null) {
      this.servername = h.getServername();
    }

    this._secureEstablished = true;
    if (this._tlsOptions.handshakeTimeout !== undefined && this._tlsOptions.handshakeTimeout > 0)
      this.setTimeout(0, () => this._handleTimeout());
    this.emit("secure");
  }

  _start(): void {
    if (this.connecting) {
      this.once("connect", (...a: unknown[]) => this._start());
      return;
    }

    // Socket was destroyed before the connection was established
    if (!this._handle)
      return;

    (this._handle as TLSWrap).start();
  }

  setServername(name: string): void {
    if (this._tlsOptions.isServer) {
      throw ERR_TLS_SNI_FROM_SERVER();
    }

    (this._handle as TLSWrap).setServername(name);
  }

  // tsn: `detailed` (the issuerCertificate chain) is not filled in. Without a peer certificate Node returns {} (or null
  //      without a handle), which the non-nullable PeerCertificate representation cannot hold: that stops as not supported
  getPeerCertificate(detailed?: boolean): PeerCertificate {
    const der = this._handle ? (this._handle as TLSWrap).getPeerCertificateRaw(0) : Buffer.alloc(0);
    const cert = der.length > 0 ? __x509Fields(der) : null;
    if (cert === null) __tsn2_unsupported("tls: TLSSocket.getPeerCertificate() without a peer certificate");
    return cert;
  }

  // tsn: @types/node declares the result non-nullable; before the handshake (or after close) Node gives undefined / null,
  //      which this cannot return: that case stops as not supported instead of answering wrong
  getCipher(): CipherNameAndProtocol {
    const c = this._handle ? (this._handle as TLSWrap).getCipher() : undefined;
    if (c === undefined) __tsn2_unsupported("tls: TLSSocket.getCipher() before the handshake or after close");
    return c;
  }

  getProtocol(): string | null {
    if (this._handle) return (this._handle as TLSWrap).getProtocol();
    return null;
  }

  isSessionReused(): boolean {
    return false;
  }

  disableRenegotiation(): void {}

  setMaxSendFragment(size: number): boolean {
    return true;
  }

  getSession(): Buffer | undefined {
    return undefined;
  }

  setSession(session: Buffer): void {
    __tsn2_unsupported("tls: session resumption (setSession)");
  }

  exportKeyingMaterial(length: number, label: string, context?: Buffer): Buffer {
    __tsn2_unsupported("tls: exportKeyingMaterial");
  }

  renegotiate(options: unknown, callback: (err: Error | null) => void): boolean {
    __tsn2_unsupported("tls: renegotiate");
  }
}

function onerror(owner: TLSSocket, err: Error): void {
  if (owner._hadError)
    return;

  if (!owner._secureEstablished && owner.__h2FallbackCo !== null) {
    const code = (err as { code?: unknown }).code;
    if (code === "ERR_SSL_TLSV1_ALERT_NO_APPLICATION_PROTOCOL" || code === "ERR_SSL_NO_APPLICATION_PROTOCOL") {
      const co = owner.__h2FallbackCo;
      owner.__h2FallbackCo = null;
      owner.__retryWithH2(co);
      return;
    }
  }

  owner._hadError = true;

  // Destroy socket if error happened before handshake's finish
  if (!owner._secureEstablished) {
    // When handshake fails control is not yet released,
    // so self._tlsError will return null instead of actual error

    // Set closing the socket after emitting an event since the socket needs to
    // be accessible when the `tlsClientError` event is emitted.
    owner._closeAfterHandlingError = true;
    owner.destroy(err);
  } else {
    // Emit error
    owner._emitTLSError(err);
  }
}

// Used by both client and server TLSSockets to start data flowing from _handle,
// read(0) causes a StreamBase::ReadStart, via Socket._read.
function initRead(tlsSocket: TLSSocket, socket: Socket | null): void {
  // If we were destroyed already don't bother reading
  if (!tlsSocket._handle)
    return;

  // Socket already has some buffered data - emulate receiving it
  if (socket !== null && socket.readableLength) {
    let buf: unknown;
    while ((buf = socket.read()) !== null)
      (tlsSocket._handle as TLSWrap).receive(buf as Buffer);
  }

  tlsSocket.read(0);
}

function onConnectSecure(self: TLSSocket): void {
  const options = self.__kConnectOptions as ConnectionOptions;

  let verifyError: Error | null | undefined = (self._handle as TLSWrap).verifyError();

  // Verify that server's identity matches it's certificate's names
  // Unless server has resumed our existing session
  if (!verifyError && !self.isSessionReused()) {
    const cert = self.getPeerCertificate();
    const check = options.checkServerIdentity ?? checkServerIdentity;
    verifyError = check(getSessionServerIdentity(options), cert);
  }

  if (verifyError) {
    self.authorized = false;
    // tsn: verifyError.code || verifyError.message, over the error classes that carry a code
    let code: string | undefined = undefined;
    // v2: any error's own string code (Node's `verifyError.code || verifyError.message`)
    const vc = (verifyError as { code?: unknown }).code;
    if (typeof vc === "string") code = vc;
    self.authorizationError = code !== undefined && code.length > 0 ? code : verifyError.message;

    if (options.rejectUnauthorized !== false) {
      self.destroy(verifyError);
      return;
    }
  } else {
    self.authorized = true;
  }
  self.secureConnecting = false;
  self.emit("secureConnect");

  self.__kIsVerified = true;

  self.removeListener("end", self.__onConnectEnd);
}

function onConnectEnd(self: TLSSocket): void {
  // NOTE: This logic is shared with _http_client.js
  if (!self._hadError) {
    const options = self.__kConnectOptions as ConnectionOptions;
    self._hadError = true;
    const error = new TLSConnResetException("Client network socket disconnected " +
                                            "before secure TLS connection was " +
                                            "established");
    error.path = options.path;
    error.host = options.host;
    error.port = options.port;
    error.localAddress = options.localAddress;
    self.destroy(error);
  }
}

function getSessionServerIdentity(options: ConnectionOptions): string {
  // `||`: an empty servername (what the http(s) agent sets for an IP host) falls through to the host
  return options.servername ||
         options.host ||
         options.socket?._host ||
         "localhost";
}

// Arguments: [port,] [host,] [options,] [cb]
// tsn: normalizeConnectArgs is done by the entry points in lib/node/tls.ts; this takes the merged options
export function __connect(opts: ConnectionOptions, cb?: () => void): TLSSocket {
  const allowUnauthorized = processEnv.NODE_TLS_REJECT_UNAUTHORIZED === "0";
  const options: ConnectionOptions = {
    rejectUnauthorized: !allowUnauthorized,
    minDHSize: 1024,
    ...opts,
  };
  if (options.checkServerIdentity === undefined) options.checkServerIdentity = checkServerIdentity;

  const context = options.secureContext ?? __createSecureContext(options, false);

  const tlssock = new TLSSocket(options.socket ?? null, {
    allowHalfOpen: options.allowHalfOpen,
    pipe: !!options.path,
    secureContext: context,
    isServer: false,
    requestCert: true,
    rejectUnauthorized: options.rejectUnauthorized !== false,
    ALPNProtocols: options.ALPNProtocols,
    highWaterMark: options.highWaterMark,
    noDelay: options.noDelay,
    keepAlive: options.keepAlive,
    keepAliveInitialDelay: options.keepAliveInitialDelay,
  });

  options.rejectUnauthorized = options.rejectUnauthorized !== false;

  tlssock.__kConnectOptions = options;

  if (cb)
    tlssock.once("secureConnect", (...a: unknown[]) => cb());

  if (!options.socket) {
    // If user provided the socket, it's their responsibility to manage its
    // connectivity. If we created one internally, we connect it.
    if (options.timeout) {
      tlssock.setTimeout(options.timeout);
    }

    const co: NetConnectOptions = {
      port: options.port, host: options.host, path: options.path, localAddress: options.localAddress, localPort: options.localPort,
      family: options.family, autoSelectFamily: options.autoSelectFamily, autoSelectFamilyAttemptTimeout: options.autoSelectFamilyAttemptTimeout,
    };
    if (co.port === undefined && co.path === undefined) co.port = 443; // tsn: normalizeArgs leaves port undefined; Node's https passes 443
    const protos = options.ALPNProtocols;
    if (!options.secureContext && protos && protos.includes("h2") && protos.some((p) => p !== "h2")) {
      tlssock.__h2FallbackCo = co;
    }
    tlssock.connect(co, () => tlssock._start());
  }

  tlssock._releaseControl();

  if (options.servername) {
    // tsn: the DEP0123 warning for an IP servername is not printed
    tlssock.setServername(options.servername);
  } else if (options.host !== undefined && isIP(options.host) === 0) {
    // tsn: Node's https / http agents and most callers pass servername; a bare tls.connect({ host }) sends SNI too
    //      (OpenSSL sends none without setServername, but rustls needs the name to check against: same result)
    (tlssock._handle as TLSWrap).setServername(options.host);
  } else if (options.host !== undefined) {
    (tlssock._handle as TLSWrap).setServername(options.host);
  }

  if (options.socket)
    tlssock._start();

  tlssock.on("secure", (...a: unknown[]) => onConnectSecure(tlssock));
  tlssock.prependListener("end", tlssock.__onConnectEnd);

  return tlssock;
}

// ---------------------------------------------------------------------------------------------------------------
// tls.Server
// ---------------------------------------------------------------------------------------------------------------

export interface TlsOptions extends SecureContextOptions, ServerOpts {
  requestCert?: boolean;
  rejectUnauthorized?: boolean;
  handshakeTimeout?: number;
  SNICallback?: unknown;
  ALPNCallback?: unknown;
  pskCallback?: unknown;
  sessionTimeout?: number;
  ticketKeys?: Buffer;
  enableTrace?: boolean;
}

export class tls_Server extends NetServer {
  _contexts: unknown[] = [];
  requestCert: boolean;
  rejectUnauthorized: boolean;
  ALPNProtocols: string[] | undefined = undefined;
  _sharedCreds: SecureContext | null = null;
  __kHandshakeTimeout: number;

  constructor(options: TlsOptions | undefined, listener?: (socket: TLSSocket) => void) {
    super(options, undefined);
    const opts: TlsOptions = options ?? {};
    this.requestCert = opts.requestCert === true;
    this.rejectUnauthorized = opts.rejectUnauthorized !== false;
    if (opts.SNICallback !== undefined) __tsn2_unsupported("tls.Server: SNICallback");
    if (opts.ALPNCallback !== undefined) __tsn2_unsupported("tls.Server: ALPNCallback");
    if (opts.pskCallback !== undefined) __tsn2_unsupported("tls.Server: pskCallback");
    if (opts.ticketKeys !== undefined) __tsn2_unsupported("tls.Server: ticketKeys");
    if (this.requestCert) __tsn2_unsupported("tls.Server: requestCert (client certificates)");

    if (opts.ALPNProtocols)
      this.ALPNProtocols = opts.ALPNProtocols;

    this.setSecureContext(opts);

    this.__kHandshakeTimeout = opts.handshakeTimeout || (120 * 1000);

    // constructor call: net.Server with tlsConnectionListener
    this.on("connection", (...a: unknown[]) => tlsConnectionListener(this, a[0] as Socket));

    if (listener) {
      this.on("secureConnection", (...a: unknown[]) => listener(a[0] as TLSSocket));
    }
  }

  setSecureContext(options: TlsOptions): void {
    if (options.key === undefined || options.cert === undefined) {
      // tsn: a server without certificate (anonymous / PSK only) is not supported; Node fails the handshake later
      __tsn2_unsupported("tls.Server without key and cert");
    }
    this._sharedCreds = __createSecureContext({
      key: options.key,
      cert: options.cert,
      ca: options.ca,
      minVersion: options.minVersion,
      maxVersion: options.maxVersion,
      ALPNProtocols: this.ALPNProtocols,
      passphrase: options.passphrase,
      pfx: options.pfx,
      crl: options.crl,
    }, true);
  }
}

function tlsConnectionListener(server: tls_Server, rawSocket: Socket): void {
  const socket = new TLSSocket(rawSocket, {
    secureContext: server._sharedCreds as SecureContext,
    isServer: true,
    server: server,
    requestCert: server.requestCert,
    rejectUnauthorized: server.rejectUnauthorized,
    handshakeTimeout: server.__kHandshakeTimeout,
    ALPNProtocols: server.ALPNProtocols,
    pauseOnConnect: server.pauseOnConnect,
  });

  socket.on("secure", (...a: unknown[]) => onServerSocketSecure(socket));

  socket.__kErrorEmitted = false;
  socket.on("close", (...a: unknown[]) => onSocketClose(socket, a[0] as boolean));
  socket.on("_tlsError", (...a: unknown[]) => onSocketTLSError(socket, a[0] as Error));
  socket.on("error", (...a: unknown[]) => onSocketTLSError(socket, a[0] as Error));
}

function onServerSocketSecure(self: TLSSocket): void {
  if (!self.destroyed && self._releaseControl()) {
    self.secureConnecting = false;
    (self._tlsOptions.server as tls_Server).emit("secureConnection", self);
  }
}

function onSocketTLSError(self: TLSSocket, err: Error): void {
  if (!self._controlReleased && !self.__kErrorEmitted) {
    self.__kErrorEmitted = true;
    (self._tlsOptions.server as tls_Server).emit("tlsClientError", err, self);
  }
}

function onSocketClose(self: TLSSocket, err: boolean): void {
  // Closed because of error - no need to emit it twice
  if (err)
    return;

  // Emit ECONNRESET
  if (!self._controlReleased && !self.__kErrorEmitted) {
    self.__kErrorEmitted = true;
    const connReset = new TLSConnResetException("socket hang up");
    (self._tlsOptions.server as tls_Server).emit("tlsClientError", connReset, self);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// lib/tls.js: checkServerIdentity and the CA certificate functions
// ---------------------------------------------------------------------------------------------------------------

function unfqdn(host: string): string {
  return host.endsWith(".") ? host.slice(0, -1) : host;
}

// tsn: `.replace(/[A-Z]/g, toLowerCase)` — only ASCII upper case letters are lowered
function splitHost(host: string): string[] {
  let s = "";
  const h = unfqdn(host);
  for (let i = 0; i < h.length; i++) {
    const c = h.charCodeAt(i);
    s += c >= 65 && c <= 90 ? String.fromCharCode(c + 32) : h[i];
  }
  return s.split(".");
}

function isBad(s: string): boolean {
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    if (c < 0x21 || c > 0x7f) return true;
  }
  return false;
}

function check(hostParts: string[], pattern: string | undefined, wildcards: boolean): boolean {
  // Empty strings, null, undefined, etc. never match.
  if (!pattern)
    return false;

  const patternParts = splitHost(pattern);

  if (hostParts.length !== patternParts.length)
    return false;

  // Pattern has empty components, e.g. "bad..example.com".
  if (patternParts.includes(""))
    return false;

  // RFC 6125 allows IDNA U-labels (Unicode) in names but we have no
  // good way to detect their encoding or normalize them so we simply
  // reject them.  Control characters and blanks are rejected as well
  // because nothing good can come from accepting them.
  if (patternParts.some(isBad))
    return false;

  // Check host parts from right to left first.
  for (let i = hostParts.length - 1; i > 0; i -= 1) {
    if (hostParts[i] !== patternParts[i])
      return false;
  }

  const hostSubdomain = hostParts[0];
  const patternSubdomain = patternParts[0];
  const patternSubdomainParts = patternSubdomain.split("*", 3);

  // Short-circuit when the subdomain does not contain a wildcard.
  // RFC 6125 does not allow wildcard substitution for components
  // containing IDNA A-labels (Punycode) so match those verbatim.
  if (patternSubdomainParts.length === 1 ||
      patternSubdomain.includes("xn--"))
    return hostSubdomain === patternSubdomain;

  if (!wildcards)
    return false;

  // More than one wildcard is always wrong.
  if (patternSubdomainParts.length > 2)
    return false;

  // *.tld wildcards are not allowed.
  if (patternParts.length <= 2)
    return false;

  const prefix = patternSubdomainParts[0];
  const suffix = patternSubdomainParts[1];

  if (prefix.length + suffix.length > hostSubdomain.length)
    return false;

  if (!hostSubdomain.startsWith(prefix))
    return false;

  if (!hostSubdomain.endsWith(suffix))
    return false;

  return true;
}

// canonicalizeIP (internal/net.js; the C++ binding): IPv4 as is, IPv6 compressed lower case
function canonicalizeIP(ip: string): string {
  if (isIP(ip) !== 6) return ip;
  // expand, then compress the longest run of zero groups (RFC 5952)
  let head = ip.toLowerCase();
  let groups: string[] = [];
  const dbl = head.indexOf("::");
  const toGroups = (s: string): string[] => (s.length === 0 ? [] : s.split(":"));
  if (dbl >= 0) {
    const a = toGroups(head.slice(0, dbl));
    const b = toGroups(head.slice(dbl + 2));
    groups = a;
    for (let i = a.length + b.length; i < 8; i++) groups.push("0");
    for (const g of b) groups.push(g);
  } else {
    groups = toGroups(head);
  }
  groups = groups.map((g) => (parseInt(g, 16)).toString(16));
  let best = -1;
  let bestLen = 0;
  for (let i = 0; i < 8;) {
    if (groups[i] === "0") {
      let j = i;
      while (j < 8 && groups[j] === "0") j++;
      if (j - i > bestLen && j - i > 1) {
        best = i;
        bestLen = j - i;
      }
      i = j;
    } else i++;
  }
  if (best < 0) return groups.join(":");
  head = groups.slice(0, best).join(":");
  const tail = groups.slice(best + bestLen).join(":");
  return head + "::" + tail;
}

function splitAltNames(altNames: string): string[] {
  // tsn: the quoted (escaped) altname form (splitEscapedAltNames) is not handled: the X.509 reader never quotes
  return altNames.split(", ");
}

export function checkServerIdentity(hostname: string, cert: PeerCertificate): Error | undefined {
  const subject = cert.subject;
  const altNames = cert.subjectaltname;
  const dnsNames: string[] = [];
  const ips: string[] = [];

  hostname = "" + hostname;
  // tsn: domainToASCII (IDNA) is the identity for ASCII names; non-ASCII host names are reported as unsupported
  if (isBad(hostname) && isIP(hostname) === 0) __tsn2_unsupported("tls.checkServerIdentity with a non-ASCII host name");
  const hostnameASCII = hostname;

  // Remove trailing dots for error messages and matching.
  hostname = unfqdn(hostname);
  const hostnameASCIIWithoutFQDN = unfqdn(hostnameASCII);

  if (altNames) {
    const split = splitAltNames(altNames);
    split.forEach((name) => {
      if (name.startsWith("DNS:")) {
        dnsNames.push(name.slice(4));
      } else if (name.startsWith("IP Address:")) {
        ips.push(canonicalizeIP(name.slice(11)));
      }
    });
  }

  let valid = false;
  let reason = "Unknown reason";

  const cn = subject?.CN;
  if (isIP(hostname)) {
    valid = ips.includes(canonicalizeIP(hostname));
    if (!valid) {
      reason =
        `IP: ${hostname} is not in the cert's list: ` + ips.join(", ");
    }
  } else if (dnsNames.length > 0 || cn) {
    const hostParts = splitHost(hostnameASCIIWithoutFQDN);
    const wildcard = (pattern: string): boolean => check(hostParts, pattern, true);

    if (dnsNames.length > 0) {
      valid = dnsNames.some(wildcard);
      if (!valid)
        reason =
          `Host: ${hostname}. is not in the cert's altnames: ${altNames}`;
    } else {
      // Match against Common Name only if no supported identifiers exist.
      if (Array.isArray(cn))
        valid = cn.some(wildcard);
      else if (cn)
        valid = wildcard(cn);

      if (!valid)
        reason = `Host: ${hostname}. is not cert's CN: ${cn}`;
    }
  } else {
    reason = "Cert does not contain a DNS name";
  }

  if (!valid) {
    return new ERR_TLS_CERT_ALTNAME_INVALID(reason, hostname, cert);
  }
  return undefined;
}

function splitPems(text: string): string[] {
  return text.length === 0 ? [] : text.split("\n-----BEGIN").map((s, i) => (i === 0 ? s : "-----BEGIN" + s));
}

let bundledRootCertificates: string[] | null = null;
let extraCACertificates: string[] | null = null;
let systemCACertificates: string[] | null = null;
let defaultCACertificates: string[] | null = null;

export function __rootCertificates(): string[] {
  bundledRootCertificates ??= splitPems(__tsn2_tls_roots(1));
  return bundledRootCertificates;
}

export function getCACertificates(type: string = "default"): string[] {
  switch (type) {
    case "default":
      defaultCACertificates ??= splitPems(__tsn2_tls_roots(0));
      return defaultCACertificates;
    case "bundled":
      return __rootCertificates();
    case "system":
      systemCACertificates ??= splitPems(__tsn2_tls_roots(3));
      return systemCACertificates;
    case "extra":
      extraCACertificates ??= splitPems(__tsn2_tls_roots(2));
      return extraCACertificates;
    default:
      throw ERR_INVALID_ARG_VALUE("type", type);
  }
}

export function setDefaultCACertificates(certs: (string | Uint8Array)[]): void {
  let pems = "";
  for (let i = 0; i < certs.length; i++) {
    const c = certs[i];
    if (typeof c === "string") {
      pems += c + "\n";
    } else {
      // tsn: a DER certificate given as bytes
      pems += "-----BEGIN CERTIFICATE-----\n" + Buffer.from(c).toString("base64") + "\n-----END CERTIFICATE-----\n";
    }
  }
  if (__tsn2_tls_set_default(pems) < 0) {
    throw new Error("error:0480006C:PEM routines::no start line");
  }
  defaultCACertificates = null; // Reset the cached default certificates
}

// PEM → DER (crypto.X509Certificate)
export function __pemToDer(pem: string): Buffer {
  return tlsBytes(__tsn2_tls_pem_der(pem));
}
