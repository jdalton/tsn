// node:crypto's JWK keys (RFC 7517 / 7518 / 8037) as Node 24's src/crypto/crypto_{keys,rsa,ec}.cc: import of RSA, EC and OKP keys
// (RSA's PKCS#1 and OKP's PKCS#8 / SubjectPublicKeyInfo DER built here and read by OpenSSL; EC keys from __tsn2_ossl_ec_key), export
// of them through __tsn2_ossl_key_param (rt/tsn2_ossl.h). Loaded only by programs with "jwk" in a string (src/nodelib.rs
// ON_DEMAND_BY); registers itself with internal/crypto_keys.ts (__setJwk), which does the argument handling around it.
import { Buffer } from "../buffer.ts";
import { Uint8Array } from "./bytes.ts";
import { codedError, codedTypeError } from "./errors.ts";
import { __setJwk, __keyBytes, __fromLatin1 } from "./crypto_keys.ts";
import type { JwkKey } from "./crypto_keys.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_ossl_error(): string;
declare function __tsn2_ossl_key_read(data: Uint8Array, pem: boolean, type: string, pass: Uint8Array | undefined, priv: boolean): string | null;
declare function __tsn2_ossl_key_public(der: Uint8Array): string | null;
declare function __tsn2_ossl_key_param(der: Uint8Array, priv: boolean, name: string, pad: number): string | null;
declare function __tsn2_ossl_ec_key(curve: string, x: Uint8Array, y: Uint8Array, d: Uint8Array | null): string | number | null;

const invalidJwk = (message?: string): TypeError => codedTypeError("ERR_CRYPTO_INVALID_JWK", message ?? "Invalid JWK format");
const b64 = (s: string): Uint8Array => Buffer.from(s, "base64");
const cat = (parts: (Uint8Array | number[])[]): Uint8Array => Buffer.concat(parts.map((p) => (p instanceof Uint8Array ? p : Buffer.from(p))));
function der(tag: number, body: Uint8Array): Uint8Array {
  const n = body.length;
  const len = n < 0x80 ? [n] : n < 0x100 ? [0x81, n] : n < 0x10000 ? [0x82, n >> 8, n & 255] : [0x83, n >> 16, (n >> 8) & 255, n & 255];
  return cat([[tag, ...len], body]);
}
// a non-negative INTEGER of big-endian bytes
function derInt(b: Uint8Array): Uint8Array {
  let i = 0;
  while (i < b.length && b[i] === 0) i++;
  const v = b.subarray(i);
  return der(2, v.length === 0 || v[0] & 0x80 ? cat([[0], v]) : v);
}
const big = (b: Uint8Array): bigint => BigInt("0x0" + Buffer.from(b).toString("hex"));
function jwkRead(data: Uint8Array, type: string, priv: boolean, message: string): Uint8Array {
  const k = __tsn2_ossl_key_read(data, false, type, undefined, priv);
  if (k === null) {
    __tsn2_ossl_error();
    throw invalidJwk(message);
  }
  return __fromLatin1(k);
}
function jwkImport(jwk: any): JwkKey {
  const kty = jwk.kty;
  if (typeof kty !== "string") throw invalidJwk();
  if (kty === "RSA") return jwkRsa(jwk);
  if (kty === "EC") return jwkEc(jwk);
  if (kty === "OKP") return jwkOkp(jwk);
  if (kty === "AKP") __tsn2_unsupported("a JWK of type AKP");
  throw invalidJwk(`${kty} is not a supported JWK key type`);
}
function jwkRsa(jwk: any): JwkKey {
  const m = "Invalid JWK RSA key";
  const n = jwk.n, e = jwk.e, d = jwk.d, oth = jwk.oth;
  if (typeof n !== "string" || typeof e !== "string" || (d !== undefined && typeof d !== "string")) throw invalidJwk(m);
  if (d === undefined) {
    if (oth !== undefined) throw invalidJwk(m);
    return { der: jwkRead(der(0x30, cat([derInt(b64(n)), derInt(b64(e))])), "pkcs1", false, m), priv: false };
  }
  const p = jwk.p, q = jwk.q, dp = jwk.dp, dq = jwk.dq, qi = jwk.qi;
  if (typeof p !== "string" || typeof q !== "string" || typeof dp !== "string" || typeof dq !== "string" || typeof qi !== "string") throw invalidJwk(m);
  if (oth !== undefined) {
    if (!Array.isArray(oth) || oth.length === 0) throw invalidJwk(m);
    __tsn2_unsupported("a JWK RSA key with other primes (oth)");
  }
  const nb = b64(n), pb = b64(p), qb = b64(q);
  if (big(pb) * big(qb) !== big(nb)) throw invalidJwk(m);
  const parts = [nb, b64(e), b64(d), pb, qb, b64(dp), b64(dq), b64(qi)].map(derInt);
  return { der: jwkRead(der(0x30, cat([[2, 1, 0], ...parts])), "pkcs1", true, m), priv: true };
}
function jwkEc(jwk: any): JwkKey {
  const m = "Invalid JWK EC key";
  const crv = jwk.crv;
  if (typeof crv !== "string") throw invalidJwk(m);
  const x = jwk.x, y = jwk.y, d = jwk.d;
  const ok = typeof x === "string" && typeof y === "string" && (d === undefined || typeof d === "string");
  const none = new Uint8Array(0);
  const r = __tsn2_ossl_ec_key(crv, ok ? b64(x) : none, ok ? b64(y) : none, ok && d !== undefined ? b64(d) : null);
  if (r === -1) throw codedTypeError("ERR_CRYPTO_INVALID_CURVE", "Invalid EC curve name");
  if (!ok || typeof r !== "string") throw invalidJwk(m);
  return { der: __fromLatin1(r), priv: d !== undefined };
}
// the OID's last byte of each curve (1.3.101.110 - 113)
const okpOid = (crv: string): number => (crv === "X25519" ? 0x6e : crv === "X448" ? 0x6f : crv === "Ed25519" ? 0x70 : crv === "Ed448" ? 0x71 : -1);
function jwkOkp(jwk: any): JwkKey {
  const m = "Invalid JWK OKP key";
  const crv = jwk.crv, x = jwk.x, d = jwk.d;
  if (typeof crv !== "string" || typeof x !== "string" || (d !== undefined && typeof d !== "string")) throw invalidJwk(m);
  const oid = okpOid(crv);
  if (oid === -1) throw invalidJwk(m);
  const alg = Buffer.from([0x30, 5, 6, 3, 0x2b, 0x65, oid]);
  const spki = der(0x30, cat([alg, der(3, cat([[0], b64(x)]))]));
  if (d === undefined) return { der: jwkRead(spki, "spki", false, m), priv: false };
  const k = jwkRead(der(0x30, cat([[2, 1, 0], alg, der(4, der(4, b64(d)))])), "pkcs8", true, m);
  const pub = __tsn2_ossl_key_public(k); // x must be d's public key
  if (pub === null || Buffer.compare(__fromLatin1(pub), spki) !== 0) {
    __tsn2_ossl_error();
    throw invalidJwk(m);
  }
  return { der: k, priv: true };
}
const EC_JWK: Record<string, [string, number]> = { prime256v1: ["P-256", 32], secp384r1: ["P-384", 48], secp521r1: ["P-521", 66], secp256k1: ["secp256k1", 32] };
function jwkExport(key: any, priv: boolean): any {
  const data = __keyBytes(key);
  const param = (name: string, pad: number): string => {
    const v = __tsn2_ossl_key_param(data, priv, name, pad);
    if (v === null) throw codedError("ERR_CRYPTO_OPERATION_FAILED", "Failed to export JWK");
    return __fromLatin1(v).toString("base64url");
  };
  const type = key.asymmetricKeyType;
  if (type === "rsa") {
    const jwk: any = { kty: "RSA", n: param("n", 0), e: param("e", 0) };
    if (priv) {
      if (__tsn2_ossl_key_param(data, true, "rsa-factor3", 0) !== null) __tsn2_unsupported("crypto.KeyObject.export as a JWK of an RSA key with more than two primes");
      jwk.d = param("d", 0);
      jwk.p = param("rsa-factor1", 0);
      jwk.q = param("rsa-factor2", 0);
      jwk.dp = param("rsa-exponent1", 0);
      jwk.dq = param("rsa-exponent2", 0);
      jwk.qi = param("rsa-coefficient1", 0);
    }
    return jwk;
  }
  if (type === "ec") {
    const curve = key.asymmetricKeyDetails.namedCurve as string;
    const c = Object.hasOwn(EC_JWK, curve) ? EC_JWK[curve] : undefined;
    if (c === undefined) throw codedError("ERR_CRYPTO_JWK_UNSUPPORTED_CURVE", `Unsupported JWK EC curve: ${curve}.`);
    const jwk: any = { kty: "EC", x: param("qx", c[1]), y: param("qy", c[1]), crv: c[0] };
    if (priv) jwk.d = param("priv", c[1]);
    return jwk;
  }
  const crv = type === "x25519" ? "X25519" : type === "x448" ? "X448" : type === "ed25519" ? "Ed25519" : type === "ed448" ? "Ed448" : "";
  if (crv === "") throw codedError("ERR_CRYPTO_JWK_UNSUPPORTED_KEY_TYPE", "Unsupported JWK Key Type.");
  const jwk: any = { kty: "OKP", crv, x: param("pub", -1) };
  if (priv) jwk.d = param("priv", -1);
  return jwk;
}

__setJwk({ importKey: jwkImport, exportKey: jwkExport });
