// crypto.X509Certificate for v2: what the certificate's own bytes give (raw, PEM, fingerprints, serial number, validity). The names
// (subject, issuer, …), the key and the checks say not supported yet, and so does a certificate whose DER does not read.
import { Buffer } from "../buffer.ts";
import { ArrayBuffer } from "./bytes.ts";
import { invalidArgType } from "./errors.ts";

declare function __tsn2_unsupported(what: string): never;

const BEGIN = /-----BEGIN (?:X509 |TRUSTED )?CERTIFICATE-----[ \t]*\r?\n([A-Za-z0-9+/=\s]*?)-----END (?:X509 |TRUSTED )?CERTIFICATE-----/;
const badCertificate = (): never => __tsn2_unsupported("crypto.X509Certificate of a certificate that does not read");

function noStartLine(): Error {
  const e: any = new Error("error:0480006C:PEM routines::no start line");
  e.library = "PEM routines";
  e.reason = "no start line";
  e.code = "ERR_OSSL_PEM_NO_START_LINE";
  return e;
}

// the DER element at p: [tag, start of the contents, end of the contents]
function element(b: Buffer, p: number, limit: number): number[] {
  if (p + 2 > limit) return badCertificate();
  const tag = b[p];
  let len = b[p + 1];
  let q = p + 2;
  if ((tag & 31) === 31 || len === 128 || len > 132) return badCertificate();
  if (len > 128) {
    const n = len - 128;
    len = 0;
    if (q + n > limit) return badCertificate();
    for (let i = 0; i < n; i++) len = len * 256 + b[q++];
  }
  if (q + len > limit) return badCertificate();
  return [tag, q, q + len];
}

// UTCTime / GeneralizedTime as milliseconds
function time(b: Buffer, e: number[]): number {
  const s = b.toString("latin1", e[1], e[2]);
  const long = e[0] === 24;
  if (!(long ? /^\d{14}Z$/ : /^\d{12}Z$/).test(s) || (!long && e[0] !== 23)) return badCertificate();
  const year = long ? +s.slice(0, 4) : +s.slice(0, 2) + (+s.slice(0, 2) < 50 ? 2000 : 1900);
  const r = s.slice(long ? 4 : 2);
  return Date.UTC(year, +r.slice(0, 2) - 1, +r.slice(2, 4), +r.slice(4, 6), +r.slice(6, 8), +r.slice(8, 10));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// as OpenSSL prints it (ASN1_TIME_print)
function timeText(ms: number): string {
  const d = new Date(ms);
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())} ${d.getUTCFullYear()} GMT`;
}

type Digest = (algorithm: string, data: Buffer) => string;

export class X509Base {
  #der: Buffer;
  #serial: string;
  #from: number;
  #to: number;
  #digest: Digest;

  constructor(buffer: unknown, digest: Digest) {
    let data: Buffer;
    if (typeof buffer === "string") data = Buffer.from(buffer);
    else if (ArrayBuffer.isView(buffer)) data = Buffer.from(buffer.buffer as any, buffer.byteOffset, buffer.byteLength);
    else throw invalidArgType("buffer", "string or an instance of Buffer, TypedArray, or DataView", buffer);
    const text = data.toString("latin1");
    const pem = BEGIN.exec(text);
    if (pem !== null) data = Buffer.from(pem[1], "base64");
    else if (text.includes("-----BEGIN ")) badCertificate();
    else if (data.length < 2 || data[0] !== 0x30 || data.length < 64) throw noStartLine();
    const cert = element(data, 0, data.length);
    if (cert[0] !== 0x30 || (pem === null && cert[2] !== data.length)) badCertificate();
    const der = Buffer.from(data.subarray(0, cert[2]));
    const tbs = element(der, cert[1], cert[2]);
    const alg = element(der, tbs[2], cert[2]);
    const sig = element(der, alg[2], cert[2]);
    if (tbs[0] !== 0x30 || alg[0] !== 0x30 || sig[0] !== 3 || sig[2] !== cert[2]) badCertificate();
    // [0] version, serial number, signature algorithm, issuer, validity
    let e = element(der, tbs[1], tbs[2]);
    if (e[0] === 0xa0) e = element(der, e[2], tbs[2]);
    if (e[0] !== 2 || e[2] === e[1] || der[e[1]] > 127) badCertificate();
    let at = e[1];
    while (at < e[2] - 1 && der[at] === 0) at++;
    this.#serial = der.toString("hex", at, e[2]).toUpperCase();
    e = element(der, e[2], tbs[2]);
    e = element(der, e[2], tbs[2]);
    e = element(der, e[2], tbs[2]);
    const from = element(der, e[1], e[2]);
    this.#from = time(der, from);
    this.#to = time(der, element(der, from[2], e[2]));
    this.#der = der;
    this.#digest = digest;
  }

  #fp(algorithm: string): string {
    return (this.#digest(algorithm, this.#der).toUpperCase().match(/../g) as string[]).join(":");
  }
  get subject(): string { return __tsn2_unsupported("X509Certificate.subject"); }
  get subjectAltName(): string | undefined { return __tsn2_unsupported("X509Certificate.subjectAltName"); }
  get issuer(): string { return __tsn2_unsupported("X509Certificate.issuer"); }
  get issuerCertificate(): unknown { return __tsn2_unsupported("X509Certificate.issuerCertificate"); }
  get infoAccess(): string | undefined { return __tsn2_unsupported("X509Certificate.infoAccess"); }
  get validFrom(): string { return timeText(this.#from); }
  get validTo(): string { return timeText(this.#to); }
  get validFromDate(): Date { return new Date(this.#from); }
  get validToDate(): Date { return new Date(this.#to); }
  get fingerprint(): string { return this.#fp("sha1"); }
  get fingerprint256(): string { return this.#fp("sha256"); }
  get fingerprint512(): string { return this.#fp("sha512"); }
  get keyUsage(): string[] | undefined { return __tsn2_unsupported("X509Certificate.keyUsage"); }
  get serialNumber(): string { return this.#serial; }
  get signatureAlgorithm(): string { return __tsn2_unsupported("X509Certificate.signatureAlgorithm"); }
  get signatureAlgorithmOid(): string { return __tsn2_unsupported("X509Certificate.signatureAlgorithmOid"); }
  get raw(): Buffer { return Buffer.from(this.#der); }
  get publicKey(): unknown { return __tsn2_unsupported("X509Certificate.publicKey"); }
  toString(): string {
    return `-----BEGIN CERTIFICATE-----\n${(this.#der.toString("base64").match(/.{1,64}/g) as string[]).join("\n")}\n-----END CERTIFICATE-----\n`;
  }
  toJSON(): string { return this.toString(); }
  get ca(): boolean { return __tsn2_unsupported("X509Certificate.ca"); }
  checkHost(name: string, options?: unknown): string | undefined { return __tsn2_unsupported("X509Certificate.checkHost"); }
  checkEmail(email: string, options?: unknown): string | undefined { return __tsn2_unsupported("X509Certificate.checkEmail"); }
  checkIP(ip: string, options?: unknown): string | undefined { return __tsn2_unsupported("X509Certificate.checkIP"); }
  checkIssued(other: unknown): boolean { return __tsn2_unsupported("X509Certificate.checkIssued"); }
  checkPrivateKey(key: unknown): boolean { return __tsn2_unsupported("X509Certificate.checkPrivateKey"); }
  verify(key: unknown): boolean { return __tsn2_unsupported("X509Certificate.verify"); }
  toLegacyObject(): unknown { return __tsn2_unsupported("X509Certificate.toLegacyObject"); }
  [Symbol.for("nodejs.util.inspect.custom")](): unknown { return __tsn2_unsupported("inspecting an X509Certificate"); }
}
