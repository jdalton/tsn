// node:crypto's KeyObject, Sign / Verify, sign / verify, generateKeyPair and Cipheriv / Decipheriv, over the system's OpenSSL
// (rt/tsn2_ossl.h): a private key is kept as PKCS#8 DER, a public one as SubjectPublicKeyInfo. Argument checks and error shapes
// follow Node 24's lib/internal/crypto/{keys,sig,cipher}.js. JWK keys: internal/crypto_jwk.ts (loaded on demand). Not here
// (reported as not supported): raw keys, exporting an encrypted key, the stream interface of Sign / Verify / Cipheriv /
// Decipheriv, and the CCM / OCB / XTS / SIV / key wrap ciphers.
import { Buffer } from "../buffer.ts";
import { StringDecoder } from "../string_decoder.ts";
import { Uint8Array, ArrayBuffer } from "./bytes.ts";
import { codedError, codedRangeError, codedTypeError, invalidArgType, invalidArgValue } from "./errors.ts";
import { validateFunction, validateObject, validateString } from "./validators.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_emit_warning_text(text: string): void;
declare function __tsn2_ossl_error(): string;
declare function __tsn2_ossl_cipher_kind(name: string): number;
declare function __tsn2_ossl_cipher_new(encrypt: boolean, name: string, kind: number, key: Uint8Array, iv: Uint8Array | null): number | null;
declare function __tsn2_ossl_cipher_free(h: number): void;
declare function __tsn2_ossl_cipher_update(h: number, data: Uint8Array, out: Uint8Array | null): number;
declare function __tsn2_ossl_cipher_final(h: number, out: Uint8Array): number;
declare function __tsn2_ossl_cipher_tag(h: number, tag: Uint8Array, set: boolean): boolean;
declare function __tsn2_ossl_cipher_padding(h: number, on: boolean): boolean;
declare function __tsn2_ossl_key_read(data: Uint8Array, pem: boolean, type: string, pass: Uint8Array | undefined, priv: boolean): string | null;
declare function __tsn2_ossl_key_public(der: Uint8Array): string | null;
declare function __tsn2_ossl_key_info(der: Uint8Array, priv: boolean): string | null;
declare function __tsn2_ossl_key_traditional(der: Uint8Array, priv: boolean): string | null;
declare function __tsn2_ossl_key_equal(a: Uint8Array, b: Uint8Array, priv: boolean): boolean;
declare function __tsn2_ossl_key_gen(type: string, bits: number, curve: string): string | null;
declare function __tsn2_ossl_digest_known(name: string): boolean;
declare function __tsn2_ossl_sign(der: Uint8Array, digest: string | undefined, data: Uint8Array, padding: number | undefined, salt: number | undefined, p1363: boolean): string | null;
declare function __tsn2_ossl_derive(priv: Uint8Array, pub: Uint8Array): string | null;
declare function __tsn2_ossl_verify(der: Uint8Array, digest: string | undefined, data: Uint8Array, sig: Uint8Array, padding: number | undefined, salt: number | undefined, p1363: boolean): boolean | null;

// (URL itself would bring the URL parser into every program that uses crypto)
const isUrl = (v: any): boolean => typeof v === "object" && v !== null && typeof v.href === "string" && typeof v.protocol === "string";
const nullProto = (o: Record<string, unknown>): any => Object.assign(Object.create(null), o);
const CIPHER_LIST = "TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_128_GCM_SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-AES256-GCM-SHA384:DHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-SHA256:DHE-RSA-AES128-SHA256:ECDHE-RSA-AES256-SHA384:DHE-RSA-AES256-SHA384:ECDHE-RSA-AES256-SHA256:DHE-RSA-AES256-SHA256:HIGH:!aNULL:!eNULL:!EXPORT:!DES:!RC4:!MD5:!PSK:!SRP:!CAMELLIA";
export const constants = nullProto({
  OPENSSL_VERSION_NUMBER: 810549392, SSL_OP_ALL: 2147485776, SSL_OP_ALLOW_NO_DHE_KEX: 1024,
  SSL_OP_ALLOW_UNSAFE_LEGACY_RENEGOTIATION: 262144, SSL_OP_CIPHER_SERVER_PREFERENCE: 4194304, SSL_OP_CISCO_ANYCONNECT: 32768,
  SSL_OP_COOKIE_EXCHANGE: 8192, SSL_OP_CRYPTOPRO_TLSEXT_BUG: 2147483648, SSL_OP_DONT_INSERT_EMPTY_FRAGMENTS: 2048,
  SSL_OP_LEGACY_SERVER_CONNECT: 4, SSL_OP_NO_COMPRESSION: 131072, SSL_OP_NO_ENCRYPT_THEN_MAC: 524288, SSL_OP_NO_QUERY_MTU: 4096,
  SSL_OP_NO_RENEGOTIATION: 1073741824, SSL_OP_NO_SESSION_RESUMPTION_ON_RENEGOTIATION: 65536, SSL_OP_NO_SSLv2: 0,
  SSL_OP_NO_SSLv3: 33554432, SSL_OP_NO_TICKET: 16384, SSL_OP_NO_TLSv1: 67108864, SSL_OP_NO_TLSv1_1: 268435456,
  SSL_OP_NO_TLSv1_2: 134217728, SSL_OP_NO_TLSv1_3: 536870912, SSL_OP_PRIORITIZE_CHACHA: 2097152, SSL_OP_TLS_ROLLBACK_BUG: 8388608,
  ENGINE_METHOD_RSA: 1, ENGINE_METHOD_DSA: 2, ENGINE_METHOD_DH: 4, ENGINE_METHOD_RAND: 8, ENGINE_METHOD_EC: 2048,
  ENGINE_METHOD_CIPHERS: 64, ENGINE_METHOD_DIGESTS: 128, ENGINE_METHOD_PKEY_METHS: 512, ENGINE_METHOD_PKEY_ASN1_METHS: 1024,
  ENGINE_METHOD_ALL: 65535, ENGINE_METHOD_NONE: 0, DH_CHECK_P_NOT_SAFE_PRIME: 2, DH_CHECK_P_NOT_PRIME: 1, DH_UNABLE_TO_CHECK_GENERATOR: 4,
  DH_NOT_SUITABLE_GENERATOR: 8, RSA_PKCS1_PADDING: 1, RSA_SSLV23_PADDING: 2, RSA_NO_PADDING: 3, RSA_PKCS1_OAEP_PADDING: 4,
  RSA_X931_PADDING: 5, RSA_PKCS1_PSS_PADDING: 6, RSA_PSS_SALTLEN_DIGEST: -1, RSA_PSS_SALTLEN_MAX_SIGN: -2, RSA_PSS_SALTLEN_AUTO: -2,
  defaultCoreCipherList: CIPHER_LIST, TLS1_VERSION: 769, TLS1_1_VERSION: 770, TLS1_2_VERSION: 771, TLS1_3_VERSION: 772,
  POINT_CONVERSION_COMPRESSED: 2, POINT_CONVERSION_UNCOMPRESSED: 4, POINT_CONVERSION_HYBRID: 6, defaultCipherList: CIPHER_LIST,
});

// ---- errors ----
// OpenSSL's library numbers that Node puts into its error codes
const LIBS: Record<string, string> = {
  2: "SYS", 3: "BN", 4: "RSA", 5: "DH", 6: "EVP", 7: "BUF", 8: "OBJ", 9: "PEM", 10: "DSA", 11: "X509", 13: "ASN1", 14: "CONF", 15: "CRYPTO", 16: "EC",
  20: "SSL", 32: "BIO", 33: "PKCS7", 34: "X509V3", 35: "PKCS12", 36: "RAND", 37: "DSO", 38: "ENGINE", 39: "OCSP", 40: "UI", 41: "COMP", 42: "ECDSA",
  43: "ECDH", 44: "OSSL_STORE", 45: "FIPS", 46: "CMS", 47: "TS", 48: "HMAC", 50: "CT", 51: "ASYNC", 52: "KDF", 53: "SM2",
};
// the error of the failed call, as Node decorates it (withStack: opensslErrorStack, for the calls where Node gives it)
function osslError(withStack: boolean, fallback: string): Error {
  const text = __tsn2_ossl_error();
  if (text === "") return new Error(fallback);
  const all = text.split("\n").map((l) => l.split("\t"));
  const [num, library, reason, message] = all[0];
  const err: any = new Error(message);
  if (withStack) err.opensslErrorStack = all.map((e) => e[3]).reverse();
  if (library) err.library = library;
  if (reason) {
    err.reason = reason;
    const lib = LIBS[num];
    err.code = "ERR_" + (lib === "SSL" ? "" : "OSSL_") + (lib === undefined ? "" : lib + "_") + reason.toUpperCase().replaceAll(" ", "_");
  }
  return err;
}
const invalidState = (op: string): Error => codedError("ERR_CRYPTO_INVALID_STATE", `Invalid state for operation ${op}`);

// ---- bytes ----
const isBytes = (v: unknown): boolean => ArrayBuffer.isView(v as any) || v instanceof ArrayBuffer;
function bytesOf(v: any): Uint8Array {
  if (v instanceof Uint8Array) return v;
  return ArrayBuffer.isView(v) ? new Uint8Array(v.buffer as any, v.byteOffset, v.byteLength) : new Uint8Array(v);
}
function encoded(value: string, encoding: unknown): Uint8Array {
  return Buffer.from(value, (encoding === undefined || encoding === null || encoding === "buffer" ? "utf8" : encoding) as string);
}
function bufferOrView(v: unknown, name: string, encoding?: unknown): Uint8Array {
  if (typeof v === "string") return encoded(v, encoding);
  if (!isBytes(v)) throw invalidArgType(name, "string or an instance of ArrayBuffer, Buffer, TypedArray, or DataView", v);
  return bytesOf(v);
}
function dataBytes(data: unknown, encoding: unknown): Uint8Array {
  if (typeof data === "string") return encoded(data, encoding);
  if (!ArrayBuffer.isView(data as any)) throw invalidArgType("data", "string or an instance of Buffer, TypedArray, or DataView", data);
  return bytesOf(data);
}
const fromLatin1 = (s: string): Buffer => Buffer.from(s, "latin1");

// ---- keys ----
type KeyType = "secret" | "public" | "private";
let making = false;
let keyBytes: (k: any) => Uint8Array; // a key's bytes (DER, or the secret)
export class KeyObject {
  #type: KeyType;
  #data: Uint8Array;
  constructor(type: any, data: any) {
    if (type !== "secret" && type !== "public" && type !== "private") throw invalidArgValue("type", type);
    if (!making) throw invalidArgType("handle", "object", data);
    this.#type = type;
    this.#data = data;
  }
  get type(): KeyType {
    return this.#type;
  }
  equals(other: unknown): boolean {
    if (!(other instanceof KeyObject)) throw invalidArgType("otherKeyObject", "instance of KeyObject", other);
    if (this.#type !== other.#type) return false;
    if (this.#type === "secret") return Buffer.compare(this.#data, other.#data) === 0;
    return __tsn2_ossl_key_equal(this.#data, other.#data, this.#type === "private");
  }
  toCryptoKey(): never {
    return __tsn2_unsupported("crypto.KeyObject.toCryptoKey");
  }
  static from(_key: unknown): KeyObject {
    return __tsn2_unsupported("crypto.KeyObject.from");
  }
  static {
    keyBytes = (k: KeyObject) => k.#data;
  }
}
Object.defineProperty(KeyObject.prototype, Symbol.toStringTag, { value: "KeyObject", configurable: true });

function wrongKeyType(type: string, expected: string): TypeError {
  return codedTypeError("ERR_CRYPTO_INVALID_KEY_OBJECT_TYPE", `Invalid key object type ${type}, expected ${expected}.`);
}
function incompatible(a: string, b: string): Error {
  return codedError("ERR_CRYPTO_INCOMPATIBLE_KEY_OPTIONS", `The selected key encoding ${a} ${b}.`);
}

class SecretKeyObject extends KeyObject {
  constructor(data: Uint8Array) {
    super("secret", data);
  }
  get symmetricKeySize(): number {
    return keyBytes(this).length;
  }
  export(options?: any): Buffer {
    if (options !== undefined) {
      validateObject(options, "options");
      if (options.format === "jwk") return { kty: "oct", k: Buffer.from(keyBytes(this)).toString("base64url") };
      if (options.format !== undefined && options.format !== "buffer") throw invalidArgValue("options.format", options.format, "must be one of: undefined, 'buffer', 'jwk'");
    }
    return Buffer.from(keyBytes(this));
  }
}

class AsymmetricKeyObject extends KeyObject {
  #info: string[] | undefined;
  #details(): string[] {
    if (this.#info === undefined) {
      const t = __tsn2_ossl_key_info(keyBytes(this), this.type === "private");
      if (t === null) throw osslError(true, "Unsupported key");
      this.#info = t.split("\t");
    }
    return this.#info;
  }
  get asymmetricKeyType(): string {
    return this.#details()[0].toLowerCase();
  }
  get asymmetricKeyDetails(): Record<string, unknown> {
    const [type, bits, curve, exponent] = this.#details();
    if (type === "RSA") return { modulusLength: Number(bits), publicExponent: BigInt(exponent) };
    if (type === "EC") return { namedCurve: curve };
    if (type === "ED25519" || type === "X25519" || type === "ED448" || type === "X448") return {};
    return __tsn2_unsupported(`crypto.KeyObject.asymmetricKeyDetails of a key of type ${type.toLowerCase()}`);
  }
}

function pem(label: string, der: Uint8Array): string {
  const b = Buffer.from(der).toString("base64");
  let out = `-----BEGIN ${label}-----\n`;
  for (let i = 0; i < b.length; i += 64) out += b.slice(i, i + 64) + "\n";
  return out + `-----END ${label}-----\n`;
}
// export(options) of a public / private key: PEM text or DER bytes
function exportKey(key: AsymmetricKeyObject, options: any, isPublic: boolean): string | Buffer {
  const o = options;
  if (!isPublic && o?.passphrase !== undefined && o.format !== "pem" && o.format !== "der") throw incompatible(String(o.format), "does not support encryption");
  if (o?.format === "jwk") return jwk("crypto.KeyObject.export as a JWK").exportKey(key, !isPublic);
  if (o?.format === "raw-public" || o?.format === "raw-private" || o?.format === "raw-seed") __tsn2_unsupported(`crypto.KeyObject.export as ${o.format}`);
  validateObject(o, "options");
  if (o.format !== "pem" && o.format !== "der") throw invalidArgValue("options.format", o.format);
  const kind = key.asymmetricKeyType;
  const type = o.type;
  if (type === "pkcs1") {
    if (kind !== "rsa") throw incompatible("pkcs1", "can only be used for RSA keys");
  } else if (type === "sec1" && !isPublic) {
    if (kind !== "ec") throw incompatible("sec1", "can only be used for EC keys");
  } else if (type !== (isPublic ? "spki" : "pkcs8")) throw invalidArgValue("options.type", type);
  if (!isPublic) {
    if (o.cipher !== undefined && o.cipher !== null) __tsn2_unsupported("crypto.KeyObject.export of an encrypted key");
    if (o.passphrase !== undefined) throw invalidArgValue("options.cipher", o.cipher, "is required when a passphrase is specified");
  }
  let der: Uint8Array = keyBytes(key);
  let label = isPublic ? "PUBLIC KEY" : "PRIVATE KEY";
  if (type === "pkcs1" || type === "sec1") {
    const t = __tsn2_ossl_key_traditional(der, !isPublic);
    if (t === null) throw osslError(true, "Failed to encode the key");
    der = fromLatin1(t);
    label = (type === "pkcs1" ? "RSA " : "EC ") + label;
  }
  return o.format === "pem" ? pem(label, der) : Buffer.from(der);
}
class PublicKeyObject extends AsymmetricKeyObject {
  constructor(data: Uint8Array) {
    super("public", data);
  }
  export(options?: any): any {
    return exportKey(this, options, true);
  }
}
class PrivateKeyObject extends AsymmetricKeyObject {
  constructor(data: Uint8Array) {
    super("private", data);
  }
  export(options?: any): any {
    return exportKey(this, options, false);
  }
}
function newKey(type: KeyType, data: Uint8Array): KeyObject {
  making = true;
  try {
    return type === "secret" ? new SecretKeyObject(data) : type === "public" ? new PublicKeyObject(data) : new PrivateKeyObject(data);
  } finally {
    making = false;
  }
}
// a secret key's bytes (createHmac)
export function secretBytes(key: KeyObject): Uint8Array {
  if (key.type !== "secret") throw wrongKeyType(key.type, "secret");
  return keyBytes(key);
}

// what a key argument is used for, as Node's contexts: consuming a public (or private) key, a private one; creating one
const kConsumePublic = 0, kConsumePrivate = 1, kCreatePublic = 2, kCreatePrivate = 3;
function keyArgTypes(ctx: number): string {
  const l = ["ArrayBuffer", "Buffer", "TypedArray", "DataView"];
  if (ctx !== kCreatePrivate) l.push("KeyObject", "CryptoKey");
  if (ctx === kConsumePrivate || ctx === kCreatePrivate) l.push("URL");
  return "string or an instance of " + l.slice(0, -1).join(", ") + ", or " + l[l.length - 1];
}
function keyFromObject(key: KeyObject, ctx: number, wantPrivate: boolean): Uint8Array {
  if (ctx === kCreatePrivate) throw invalidArgType("key", keyArgTypes(ctx), key);
  if (key.type !== "private") {
    if (ctx === kConsumePrivate || ctx === kCreatePublic) throw wrongKeyType(key.type, "private");
    if (key.type !== "public") throw wrongKeyType(key.type, "private or public");
    return keyBytes(key);
  }
  return wantPrivate ? keyBytes(key) : publicOf(keyBytes(key));
}
function publicOf(der: Uint8Array): Uint8Array {
  const p = __tsn2_ossl_key_public(der);
  if (p === null) throw osslError(true, "Failed to read the key");
  return fromLatin1(p);
}
function readKey(data: Uint8Array, isPem: boolean, type: string, pass: Uint8Array | undefined, wantPrivate: boolean): Uint8Array {
  const k = __tsn2_ossl_key_read(data, isPem, type, pass, wantPrivate);
  if (k === null) throw osslError(true, "Failed to read asymmetric key");
  return fromLatin1(k);
}
// a key argument as DER: PKCS#8 when ctx wants a private key, else SubjectPublicKeyInfo
function keyArg(key: any, ctx: number, name: string): Uint8Array {
  const wantPrivate = ctx === kConsumePrivate || ctx === kCreatePrivate;
  if (typeof key === "string") return readKey(encoded(key, "utf8"), true, "", undefined, wantPrivate);
  if (key instanceof KeyObject) return keyFromObject(key, ctx, wantPrivate);
  if (isBytes(key)) return readKey(bytesOf(key), true, "", undefined, wantPrivate);
  if (key === null || typeof key !== "object") throw invalidArgType(name, keyArgTypes(ctx), key);
  if (isUrl(key)) __tsn2_unsupported("a crypto key given as a URL");
  const data = key.key;
  if (data instanceof KeyObject) return keyFromObject(data, ctx, wantPrivate);
  const f = key.format;
  if (f === "jwk") {
    validateObject(data, `${name}.key`);
    const k = jwk("a crypto key given as a JWK").importKey(data);
    if (ctx === kCreatePrivate && !k.priv) throw codedTypeError("ERR_CRYPTO_INVALID_JWK", "JWK does not contain private key material");
    // (a public JWK where a private key is wanted goes on as it is, as in Node: OpenSSL's operation refuses it)
    return wantPrivate || !k.priv ? k.der : publicOf(k.der);
  }
  if (f === "raw-public" || f === "raw-private" || f === "raw-seed") __tsn2_unsupported(`a crypto key given as ${f}`);
  if (typeof data !== "string" && !isBytes(data)) {
    if (isUrl(data)) __tsn2_unsupported("a crypto key given as a URL");
    throw invalidArgType(`${name}.key`, keyArgTypes(ctx), data);
  }
  if (f !== undefined && f !== "pem" && f !== "der") throw invalidArgValue(`${name}.format`, f);
  const type = key.type;
  const known = type === "pkcs1" || (type === "spki" && !wantPrivate) || type === "pkcs8" || type === "sec1" || (type === undefined && f !== "der");
  if (!known) throw invalidArgValue(`${name}.type`, type);
  let pass = key.passphrase;
  if (pass !== undefined) {
    if (typeof pass !== "string" && !isBytes(pass)) throw invalidArgValue(`${name}.passphrase`, pass);
    pass = typeof pass === "string" ? encoded(pass, key.encoding) : bytesOf(pass);
    if (f === "der") __tsn2_unsupported("an encrypted crypto key in DER");
  }
  return readKey(typeof data === "string" ? encoded(data, key.encoding) : bytesOf(data), f !== "der", type ?? "", pass, wantPrivate);
}

// JWK import / export (internal/crypto_jwk.ts): loaded only by programs with "jwk" in a string (src/nodelib.rs ON_DEMAND_BY);
// it registers itself here
export type JwkKey = { der: Uint8Array; priv: boolean };
type Jwk = { importKey(jwk: any): JwkKey; exportKey(key: any, priv: boolean): any };
let registeredJwk: Jwk | undefined;
export function __setJwk(j: Jwk): void {
  registeredJwk = j;
}
function jwk(what: string): Jwk {
  if (registeredJwk === undefined) return __tsn2_unsupported(what + " reached without the program naming \"jwk\"");
  return registeredJwk;
}
export const __keyBytes = (k: KeyObject): Uint8Array => keyBytes(k);
export { fromLatin1 as __fromLatin1 };

export function createPrivateKey(key: any): KeyObject {
  return newKey("private", keyArg(key, kCreatePrivate, "key"));
}
export function createPublicKey(key: any): KeyObject {
  return newKey("public", keyArg(key, kCreatePublic, "key"));
}
export function createSecretKey(key: any, encoding?: string): KeyObject {
  if (typeof key !== "string" && !isBytes(key)) throw invalidArgType("key", "string or an instance of ArrayBuffer, Buffer, TypedArray, or DataView", key);
  return newKey("secret", Uint8Array.from(bufferOrView(key, "key", encoding)));
}

// ---- signatures ----
type SigOptions = { padding: number | undefined; salt: number | undefined; p1363: boolean };
function intOption(name: string, options: any): number | undefined {
  const v = options[name];
  if (v === undefined) return undefined;
  if (v === v >> 0) return v;
  throw invalidArgValue(`options.${name}`, v);
}
function sigOptions(key: any): SigOptions {
  const padding = intOption("padding", key);
  let salt = intOption("saltLength", key);
  if (key.padding === constants.RSA_PKCS1_PSS_PADDING && salt === undefined) salt = constants.RSA_PSS_SALTLEN_MAX_SIGN;
  let p1363 = false;
  if (typeof key === "object") {
    const enc = key.dsaEncoding ?? "der";
    if (enc === "ieee-p1363") p1363 = true;
    else if (enc !== "der") throw invalidArgValue("options.dsaEncoding", key.dsaEncoding);
    if (key.context !== undefined) __tsn2_unsupported("a crypto signature with options.context");
  }
  // (a salt length means something with PSS only: OpenSSL refuses it otherwise, Node does not pass it)
  return { padding, salt: padding === constants.RSA_PKCS1_PSS_PADDING ? salt : undefined, p1363 };
}
const keyRequired = (): Error => codedError("ERR_CRYPTO_SIGN_KEY_REQUIRED", "No key provided to sign");
function signBytes(der: Uint8Array, digest: string | undefined, data: Uint8Array, o: SigOptions): Buffer {
  const s = __tsn2_ossl_sign(der, digest, data, o.padding, o.salt, o.p1363);
  if (s === null) throw osslError(false, "Signing failed");
  return fromLatin1(s);
}

class SignBase {
  _digest: string;
  _chunks: Uint8Array[] | undefined = [];
  constructor(algorithm: any) {
    validateString(algorithm, "algorithm");
    if (!__tsn2_ossl_digest_known(algorithm)) throw codedTypeError("ERR_CRYPTO_INVALID_DIGEST", "Invalid digest");
    this._digest = algorithm;
  }
  update(data: unknown, encoding?: string): this {
    const bytes = dataBytes(data, encoding);
    if (this._chunks === undefined) throw codedError("ERR_CRYPTO_INVALID_STATE", "Not initialised");
    this._chunks.push(Uint8Array.from(bytes));
    return this;
  }
  _take(): Uint8Array {
    const c = this._chunks;
    if (c === undefined) throw codedError("ERR_CRYPTO_INVALID_STATE", "Not initialised");
    this._chunks = undefined;
    return Buffer.concat(c);
  }
  write(): never { return __tsn2_unsupported("crypto.Sign / Verify as a stream"); }
  end(): never { return __tsn2_unsupported("crypto.Sign / Verify as a stream"); }
  on(): never { return __tsn2_unsupported("crypto.Sign / Verify as a stream"); }
  once(): never { return __tsn2_unsupported("crypto.Sign / Verify as a stream"); }
}
export class Sign extends SignBase {
  sign(privateKey: any, encoding?: string): any {
    if (!privateKey) throw keyRequired();
    const der = keyArg(privateKey, kConsumePrivate, "privateKey");
    const o = sigOptions(privateKey);
    const s = signBytes(der, this._digest, this._take(), o);
    return encoding && encoding !== "buffer" ? s.toString(encoding) : s;
  }
}
export class Verify extends SignBase {
  verify(key: any, signature: any, encoding?: string): boolean {
    const der = keyArg(key, kConsumePublic, "key");
    const o = sigOptions(key);
    const sig = bufferOrView(signature, "signature", encoding);
    const r = __tsn2_ossl_verify(der, this._digest, this._take(), sig, o.padding, o.salt, o.p1363);
    if (r === null) throw osslError(false, "Verification failed");
    return r;
  }
}
export function createSign(algorithm: string, _options?: unknown): Sign {
  return new Sign(algorithm);
}
export function createVerify(algorithm: string, _options?: unknown): Verify {
  return new Verify(algorithm);
}
function oneShotDigest(algorithm: any): string | undefined {
  if (algorithm === null || algorithm === undefined) return undefined;
  if (!__tsn2_ossl_digest_known(algorithm)) throw codedTypeError("ERR_CRYPTO_INVALID_DIGEST", `Invalid digest: ${algorithm}`);
  return algorithm;
}
// the result of f to callback(error, result) in a later turn, or returned
function deliver<T>(callback: any, f: () => T): any {
  if (callback === undefined) return f();
  setImmediate(() => {
    let r: T;
    try {
      r = f();
    } catch (e) {
      callback(e);
      return;
    }
    callback(null, r);
  });
}
export function sign(algorithm: any, data: any, key: any, callback?: any): any {
  if (algorithm !== null && algorithm !== undefined) validateString(algorithm, "algorithm");
  if (callback !== undefined) validateFunction(callback, "callback");
  const bytes = bufferOrView(data, "data");
  if (!key) throw keyRequired();
  const o = sigOptions(key);
  const der = keyArg(key, kConsumePrivate, "key");
  const digest = oneShotDigest(algorithm);
  return deliver(callback, () => signBytes(der, digest, bytes, o));
}
export function verify(algorithm: any, data: any, key: any, signature: any, callback?: any): any {
  if (algorithm !== null && algorithm !== undefined) validateString(algorithm, "algorithm");
  if (callback !== undefined) validateFunction(callback, "callback");
  const bytes = bufferOrView(data, "data");
  const o = sigOptions(key);
  const sig = bufferOrView(signature, "signature");
  const der = keyArg(key, kConsumePublic, "key");
  const digest = oneShotDigest(algorithm);
  return deliver(callback, () => {
    const r = __tsn2_ossl_verify(der, digest, bytes, sig, o.padding, o.salt, o.p1363);
    if (r === null) throw osslError(false, "Verification failed");
    return r;
  });
}

// ---- key agreement: crypto.diffieHellman({ privateKey, publicKey }[, callback]) (Node's statelessDH: the keys in any form a key
// argument takes; two KeyObjects must be of one type). The DiffieHellman / ECDH classes are not here ----
const DH_KEY_TYPES = ["dh", "ec", "x448", "x25519"];
export function diffieHellman(options: any, callback?: any): any {
  validateObject(options, "options");
  if (callback !== undefined) validateFunction(callback, "callback");
  const { privateKey, publicKey } = options;
  if (privateKey === undefined) throw invalidArgValue("options.privateKey", privateKey);
  if (publicKey === undefined) throw invalidArgValue("options.publicKey", publicKey);
  if (privateKey instanceof KeyObject && privateKey.type === "private" && publicKey instanceof KeyObject && publicKey.type !== "secret") {
    const a = (privateKey as AsymmetricKeyObject).asymmetricKeyType, b = (publicKey as AsymmetricKeyObject).asymmetricKeyType;
    if (a !== b || DH_KEY_TYPES.indexOf(a) === -1) throw codedError("ERR_CRYPTO_INCOMPATIBLE_KEY", `Incompatible key types for Diffie-Hellman: ${a} and ${b}`);
  }
  const pub = keyArg(publicKey, kConsumePublic, "options.publicKey");
  const priv = keyArg(privateKey, kConsumePrivate, "options.privateKey");
  return deliver(callback, () => {
    const s = __tsn2_ossl_derive(priv, pub);
    if (s === null) throw osslError(true, "Failed to perform Diffie-Hellman key agreement");
    return fromLatin1(s);
  });
}

// ---- key pairs ----
export function generateKeyPairSync(type: any, options?: any): any {
  validateString(type, "type");
  const o = options ?? {};
  let der: string | null;
  if (type === "rsa") {
    if (typeof o.modulusLength !== "number") throw invalidArgType("options.modulusLength", "number", o.modulusLength);
    if (o.publicExponent !== undefined && o.publicExponent !== 0x10001) __tsn2_unsupported("crypto.generateKeyPair with a publicExponent");
    der = __tsn2_ossl_key_gen("RSA", o.modulusLength, "");
  } else if (type === "ec") {
    validateString(o.namedCurve, "options.namedCurve");
    if (o.paramEncoding !== undefined && o.paramEncoding !== "named") __tsn2_unsupported("crypto.generateKeyPair with a paramEncoding");
    der = __tsn2_ossl_key_gen("EC", 0, o.namedCurve);
    if (der === null) {
      __tsn2_ossl_error();
      throw codedTypeError("ERR_CRYPTO_INVALID_CURVE", "Invalid EC curve name");
    }
  } else if (type === "ed25519" || type === "x25519" || type === "ed448" || type === "x448") der = __tsn2_ossl_key_gen(type.toUpperCase(), 0, "");
  else return __tsn2_unsupported(`crypto.generateKeyPair of type ${type}`);
  if (der === null) throw osslError(false, "Key generation job failed");
  const priv = fromLatin1(der);
  const privateKey = newKey("private", priv) as PrivateKeyObject;
  const publicKey = newKey("public", publicOf(priv)) as PublicKeyObject;
  return {
    publicKey: o.publicKeyEncoding === undefined ? publicKey : publicKey.export(o.publicKeyEncoding),
    privateKey: o.privateKeyEncoding === undefined ? privateKey : privateKey.export(o.privateKeyEncoding),
  };
}
export function generateKeyPair(type: any, options: any, callback?: any): void {
  const cb = typeof options === "function" ? options : callback;
  const o = typeof options === "function" ? undefined : options;
  validateFunction(cb, "callback");
  deliver((err: unknown, r: any) => (err ? cb(err) : cb(null, r.publicKey, r.privateKey)), () => generateKeyPairSync(type, o));
}
(generateKeyPair as any)[Symbol.for("nodejs.util.promisify.custom")] = (type: any, options: any) =>
  new Promise((resolve, reject) => {
    generateKeyPair(type, options, (err: unknown, publicKey: unknown, privateKey: unknown) => (err ? reject(err) : resolve({ publicKey, privateKey })));
  });

// ---- ciphers ----
let tagWarned = false;
const validTag = (n: number): boolean => n === 4 || n === 8 || (n >= 12 && n <= 16);
const badTag = (n: number): TypeError => codedTypeError("ERR_CRYPTO_INVALID_AUTH_TAG", `Invalid authentication tag length: ${n}`);

class CipherBase {
  #h: number; // the native context; 0 after final(), which frees it (a cipher dropped before final() keeps its few hundred bytes)
  #encrypt: boolean;
  #kind: number; // 1 GCM, 2 ChaCha20-Poly1305, 0 without authentication
  #tagLength: number; // options.authTagLength, or -1
  #tag: Uint8Array | undefined; // set by setAuthTag / made by final()
  #tagPassed: boolean = false;
  #decoder: any = null;
  constructor(cipher: any, key: any, iv: any, options: any, encrypt: boolean) {
    validateString(cipher, "cipher");
    const encoding = options?.encoding;
    let k: Uint8Array;
    if (key instanceof KeyObject) k = secretBytes(key);
    else if (typeof key === "string" || isBytes(key)) k = bufferOrView(key, "key", encoding);
    else throw invalidArgType("key", "string or an instance of ArrayBuffer, Buffer, TypedArray, DataView, KeyObject, or CryptoKey", key);
    const ivb = iv === null ? null : bufferOrView(iv, "iv");
    let tagLength = -1;
    if (options !== undefined && options !== null) {
      const v = options.authTagLength;
      if (v !== undefined && v !== null) {
        if (v >>> 0 !== v) throw invalidArgValue("options.authTagLength", v);
        tagLength = v;
      }
    }
    const kind = __tsn2_ossl_cipher_kind(cipher);
    if (kind === -1) throw codedError("ERR_CRYPTO_UNKNOWN_CIPHER", "Unknown cipher");
    if (kind === 3) __tsn2_unsupported(`the cipher ${cipher}`);
    if (kind === 1 && tagLength !== -1 && !validTag(tagLength)) throw badTag(tagLength);
    if (kind === 2 && tagLength !== -1 && (tagLength < 1 || tagLength > 16)) throw badTag(tagLength);
    const h = __tsn2_ossl_cipher_new(encrypt, cipher, kind, k, ivb);
    if (h === -1) throw codedTypeError("ERR_CRYPTO_INVALID_IV", "Invalid initialization vector");
    if (h === -2) throw codedRangeError("ERR_CRYPTO_INVALID_KEYLEN", "Invalid key length");
    if (h === null) throw osslError(false, "Failed to initialize cipher");
    this.#h = h;
    this.#encrypt = encrypt;
    this.#kind = kind;
    this.#tagLength = kind === 2 && tagLength === -1 ? 16 : tagLength;
  }
  #free(): void {
    __tsn2_ossl_cipher_free(this.#h);
    this.#h = 0;
  }
  #passTag(): boolean {
    if (this.#encrypt || this.#tag === undefined || this.#tagPassed) return true;
    this.#tagPassed = true;
    return __tsn2_ossl_cipher_tag(this.#h, this.#tag, true);
  }
  #out(bytes: Buffer, encoding: any, last: boolean): any {
    if (!encoding || encoding === "buffer") return bytes;
    if (this.#decoder === null) this.#decoder = new StringDecoder(encoding);
    const want = new StringDecoder(encoding).encoding;
    if (this.#decoder.encoding !== want) throw invalidArgValue("outputEncoding", encoding, `cannot be changed from '${this.#decoder.encoding}'`);
    return last ? this.#decoder.end(bytes) : this.#decoder.write(bytes);
  }
  update(data: any, inputEncoding?: any, outputEncoding?: any): any {
    const bytes = dataBytes(data, inputEncoding);
    if (this.#h === 0) throw new Error("Trying to add data in unsupported state");
    const out = Buffer.alloc(bytes.length + 64);
    const n = this.#passTag() ? __tsn2_ossl_cipher_update(this.#h, bytes, out) : -1;
    if (n < 0) throw osslError(false, "Trying to add data in unsupported state");
    return this.#out(Buffer.from(out.subarray(0, n)), outputEncoding, false);
  }
  final(outputEncoding?: any): any {
    if (this.#h === 0) throw codedError("ERR_CRYPTO_INVALID_STATE", "Invalid state");
    const out = Buffer.alloc(64);
    const ready = this.#passTag() && (this.#encrypt || this.#kind === 0 || this.#tag !== undefined);
    const n = ready ? __tsn2_ossl_cipher_final(this.#h, out) : -1;
    if (n < 0) {
      const err = this.#kind !== 0 ? (__tsn2_ossl_error(), new Error("Unsupported state or unable to authenticate data")) : osslError(true, "Unsupported state");
      this.#free();
      throw err;
    }
    if (this.#encrypt && this.#kind !== 0) {
      const tag = Buffer.alloc(this.#tagLength === -1 ? 16 : this.#tagLength);
      if (__tsn2_ossl_cipher_tag(this.#h, tag, false)) this.#tag = tag;
    }
    this.#free();
    return this.#out(Buffer.from(out.subarray(0, n)), outputEncoding, true);
  }
  setAutoPadding(on?: any): this {
    if (this.#h === 0 || !__tsn2_ossl_cipher_padding(this.#h, on === undefined ? false : !!on)) throw invalidState("setAutoPadding");
    return this;
  }
  setAAD(data: any, options?: any): this {
    const bytes = bufferOrView(data, "aadbuf", options?.encoding);
    if (this.#h === 0 || this.#kind === 0 || !this.#passTag() || __tsn2_ossl_cipher_update(this.#h, bytes, null) < 0) throw invalidState("setAAD");
    return this;
  }
  _getAuthTag(): Buffer {
    if (this.#h !== 0 || !this.#encrypt || this.#tag === undefined) throw invalidState("getAuthTag");
    return Buffer.from(this.#tag);
  }
  _setAuthTag(tag: any, encoding?: any): void {
    const bytes = bufferOrView(tag, "buffer", encoding);
    if (this.#h === 0 || this.#kind === 0 || this.#encrypt || this.#tag !== undefined) throw invalidState("setAuthTag");
    const n = bytes.length;
    const ok = this.#kind === 1 ? (this.#tagLength === -1 || this.#tagLength === n) && validTag(n) : this.#tagLength === n;
    if (!ok) throw badTag(n);
    if (this.#kind === 1 && this.#tagLength === -1 && n < 16 && !tagWarned) {
      tagWarned = true;
      __tsn2_emit_warning_text("[DEP0182] DeprecationWarning: Using AES-GCM authentication tags of less than 128 bits without specifying the authTagLength option when initializing decryption is deprecated.");
    }
    this.#tag = Uint8Array.from(bytes);
  }
  write(): never { return __tsn2_unsupported("crypto.Cipheriv / Decipheriv as a stream"); }
  end(): never { return __tsn2_unsupported("crypto.Cipheriv / Decipheriv as a stream"); }
  on(): never { return __tsn2_unsupported("crypto.Cipheriv / Decipheriv as a stream"); }
  once(): never { return __tsn2_unsupported("crypto.Cipheriv / Decipheriv as a stream"); }
  pipe(): never { return __tsn2_unsupported("crypto.Cipheriv / Decipheriv as a stream"); }
}
export class Cipheriv extends CipherBase {
  constructor(cipher: any, key: any, iv: any, options?: any) {
    super(cipher, key, iv, options, true);
  }
  getAuthTag(): Buffer {
    return this._getAuthTag();
  }
}
export class Decipheriv extends CipherBase {
  constructor(cipher: any, key: any, iv: any, options?: any) {
    super(cipher, key, iv, options, false);
  }
  setAuthTag(tag: any, encoding?: any): this {
    this._setAuthTag(tag, encoding);
    return this;
  }
}
export function createCipheriv(cipher: any, key: any, iv: any, options?: any): Cipheriv {
  return new Cipheriv(cipher, key, iv, options);
}
export function createDecipheriv(cipher: any, key: any, iv: any, options?: any): Decipheriv {
  return new Decipheriv(cipher, key, iv, options);
}

// getCiphers(): the ciphers Cipheriv / Decipheriv can take here (kind 0, 1, 2: the modes above), by every name OpenSSL has
// for them (its aliases too, as in Node), lower case and sorted. OpenSSL's list is sorted too; the native's '\n'-separated
// text keeps the duplicates an alias chain gives
declare function __tsn2_ossl_cipher_names(): string;
export function ciphers(): string[] {
  const names = __tsn2_ossl_cipher_names().split("\n");
  const out: string[] = [];
  for (let i = 0; i < names.length; i++) if (names[i] !== "" && out.indexOf(names[i]) === -1) out.push(names[i]);
  return out.sort();
}
