// node:tls (v2 built-in module): lib/tls.js's exports. TLSSocket, the server class, secure contexts and the CA store
// functions live in internal/tls.ts (v1's port of Node v24.21.0 lib/internal/tls/wrap.js and lib/tls.js, on v2's net and
// the rustls sessions of net/src/tls.rs through rt/tsn2_tls.h). connect / createServer take Node's argument forms.
import { TLSSocket, tls_Server, SecureContext, __connect, __createSecureContext, checkServerIdentity as checkId,
  getCACertificates as getCA, setDefaultCACertificates as setCA, __rootCertificates } from "./internal/tls.ts";
import type { ConnectionOptions, TlsOptions, SecureContextOptions, PeerCertificate } from "./internal/tls.ts";
import { normalizeArgs } from "./internal/net.ts";

declare function __tsn2_unsupported(what: string): never;

export { TLSSocket, SecureContext, tls_Server as Server };

export const CLIENT_RENEG_LIMIT = 3;
export const CLIENT_RENEG_WINDOW = 600;
// tsn: the cipher suites rustls offers (Node's default list is OpenSSL's, much longer)
export const DEFAULT_CIPHERS = "TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_128_GCM_SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-AES256-GCM-SHA384";
export const DEFAULT_ECDH_CURVE = "auto";
export const DEFAULT_MIN_VERSION = "TLSv1.2";
export const DEFAULT_MAX_VERSION = "TLSv1.3";

// tls.connect(options[, cb]) / (port[, host][, options][, cb]) / (path[, options][, cb]): lib/tls.js normalizeConnectArgs —
// net's normalizeArgs, then the TLS options object merged in (so options.host overrides a host argument)
export function connect(...args: unknown[]): TLSSocket {
  const [options, cb] = normalizeArgs(args);
  if (args[1] !== null && typeof args[1] === "object") Object.assign(options, args[1]);
  else if (args[2] !== null && typeof args[2] === "object") Object.assign(options, args[2]);
  return __connect(options as ConnectionOptions, cb === null ? undefined : (cb as () => void));
}

// createServer([options][, secureConnectionListener])
export function createServer(options?: unknown, secureConnectionListener?: unknown): tls_Server {
  if (typeof options === "function") return new tls_Server(undefined, options as (socket: TLSSocket) => void);
  return new tls_Server(options as TlsOptions | undefined, secureConnectionListener as ((socket: TLSSocket) => void) | undefined);
}

export function createSecureContext(options?: SecureContextOptions): SecureContext {
  return __createSecureContext(options ?? {}, options?.key !== undefined && options?.cert !== undefined);
}

export function checkServerIdentity(hostname: string, cert: PeerCertificate): Error | undefined {
  return checkId(hostname, cert);
}

export function getCACertificates(type?: string): string[] {
  return getCA(type ?? "default");
}

export function setDefaultCACertificates(certs: (string | Uint8Array)[]): void {
  setCA(certs);
}

// tls.rootCertificates: Node's bundled store (a frozen array; Node makes it on first read, here when the module loads, as v1)
export const rootCertificates: string[] = Object.freeze(__rootCertificates()) as string[];

export function getCiphers(): string[] {
  return ["tls_aes_128_gcm_sha256", "tls_aes_256_gcm_sha384", "tls_chacha20_poly1305_sha256", "ecdhe-ecdsa-aes128-gcm-sha256",
    "ecdhe-ecdsa-aes256-gcm-sha384", "ecdhe-ecdsa-chacha20-poly1305", "ecdhe-rsa-aes128-gcm-sha256", "ecdhe-rsa-aes256-gcm-sha384",
    "ecdhe-rsa-chacha20-poly1305"];
}
export function getCertificateCompressionAlgorithms(): string[] {
  return __tsn2_unsupported("tls.getCertificateCompressionAlgorithms");
}
export function convertALPNProtocols(protocols: unknown, out: unknown): void {
  __tsn2_unsupported("tls.convertALPNProtocols");
}

const tls = {
  CLIENT_RENEG_LIMIT, CLIENT_RENEG_WINDOW, DEFAULT_CIPHERS, DEFAULT_ECDH_CURVE, DEFAULT_MIN_VERSION, DEFAULT_MAX_VERSION, getCiphers,
  getCertificateCompressionAlgorithms,
  rootCertificates,
  getCACertificates, setDefaultCACertificates, convertALPNProtocols, checkServerIdentity, createSecureContext, SecureContext, TLSSocket,
  Server: tls_Server, createServer, connect,
};
export default tls;
