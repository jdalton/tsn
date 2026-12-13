// An end-to-end use of JWK keys: a recipient's X25519 key pair kept as JWK text, a sender sealing a chunked payload to the
// recipient's public key (ephemeral X25519 + HKDF-SHA256 + AES-256-GCM, a wrapped data key, one nonce per chunk), the recipient
// opening it. Fixed keys and nonces give byte-exact output (compared with Node); generated ones must round-trip; tampering fails.
import * as crypto from "node:crypto";

type Sealed = { epk: string; salt: string; wrapNonce: string; wrapped: string; chunks: string[] };
const TAG = 16;

function publicText(key: crypto.KeyObject): string {
  const jwk = key.export({ format: "jwk" }) as { kty?: string; crv?: string; x?: string };
  if (jwk.kty !== "OKP" || jwk.crv !== "X25519" || typeof jwk.x !== "string") throw new Error("not an X25519 key");
  return jwk.x;
}
function publicFromText(x: string): crypto.KeyObject {
  return crypto.createPublicKey({ key: { kty: "OKP", crv: "X25519", x }, format: "jwk" });
}
function newIdentity(): string {
  const { privateKey } = crypto.generateKeyPairSync("x25519");
  const jwk = privateKey.export({ format: "jwk" }) as any;
  return JSON.stringify({ x: jwk.x, d: jwk.d });
}
function identityKey(text: string): crypto.KeyObject {
  const v = JSON.parse(text);
  return crypto.createPrivateKey({ key: { kty: "OKP", crv: "X25519", x: v.x, d: v.d }, format: "jwk" });
}
function kdf(secret: Buffer | crypto.KeyObject, salt: Buffer, info: string): Buffer {
  return Buffer.from(crypto.hkdfSync("sha256", secret, salt, Buffer.from(info, "utf8"), 32));
}
function gcm(encrypt: boolean, key: Buffer, nonce: Buffer, data: Buffer, aad: Buffer): Buffer {
  if (encrypt) {
    const c = crypto.createCipheriv("aes-256-gcm", key, nonce, { authTagLength: TAG });
    c.setAAD(aad);
    return Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);
  }
  const d = crypto.createDecipheriv("aes-256-gcm", key, nonce, { authTagLength: TAG });
  d.setAAD(aad);
  d.setAuthTag(data.subarray(data.length - TAG));
  return Buffer.concat([d.update(data.subarray(0, data.length - TAG)), d.final()]);
}
const chunkNonce = (i: number): Buffer => {
  const n = Buffer.alloc(12);
  n.writeUInt32BE(i, 8);
  return n;
};

function seal(recipientX: string, payload: Buffer, chunkSize: number, fixed?: { eph: crypto.KeyObject; dataKey: Buffer; salt: Buffer; wrapNonce: Buffer }): Sealed {
  const eph = fixed?.eph ?? crypto.generateKeyPairSync("x25519").privateKey;
  const shared = crypto.diffieHellman({ privateKey: eph, publicKey: publicFromText(recipientX) });
  const salt = fixed?.salt ?? crypto.randomBytes(32);
  const kek = kdf(crypto.createSecretKey(shared), salt, "seal/kek/v1");
  const dataKey = crypto.createSecretKey(fixed?.dataKey ?? crypto.randomBytes(32));
  const wrapNonce = fixed?.wrapNonce ?? crypto.randomBytes(12);
  const epk = publicText(crypto.createPublicKey(eph));
  const wrapped = gcm(true, kek, wrapNonce, dataKey.export(), Buffer.from(epk));
  const chunkKey = kdf(dataKey, salt, "seal/chunk/v1");
  const chunks: string[] = [];
  for (let i = 0, off = 0; off < payload.length || i === 0; i++, off += chunkSize) {
    const last = off + chunkSize >= payload.length;
    chunks.push(gcm(true, chunkKey, chunkNonce(i), payload.subarray(off, off + chunkSize), Buffer.from([last ? 1 : 0])).toString("base64url"));
  }
  return { epk, salt: salt.toString("base64url"), wrapNonce: wrapNonce.toString("base64url"), wrapped: wrapped.toString("base64url"), chunks };
}
function open(identity: string, s: Sealed): Buffer {
  const priv = identityKey(identity);
  const me = publicText(crypto.createPublicKey(priv));
  if (me !== JSON.parse(identity).x) throw new Error("identity mismatch");
  const shared = crypto.diffieHellman({ privateKey: priv, publicKey: publicFromText(s.epk) });
  const salt = Buffer.from(s.salt, "base64url");
  const kek = kdf(crypto.createSecretKey(shared), salt, "seal/kek/v1");
  const dataKey = crypto.createSecretKey(gcm(false, kek, Buffer.from(s.wrapNonce, "base64url"), Buffer.from(s.wrapped, "base64url"), Buffer.from(s.epk)));
  const chunkKey = kdf(dataKey, salt, "seal/chunk/v1");
  return Buffer.concat(s.chunks.map((c, i) => gcm(false, chunkKey, chunkNonce(i), Buffer.from(c, "base64url"), Buffer.from([i === s.chunks.length - 1 ? 1 : 0]))));
}
const sha = (b: Buffer) => crypto.createHash("sha256").update(b).digest("hex");
const t = (name: string, f: () => unknown) => {
  try {
    console.log(name, JSON.stringify(f()));
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", e.code);
  }
};

// fixed: RFC 7748's Alice as the recipient, Bob as the ephemeral key
const b64u = (h: string) => Buffer.from(h, "hex").toString("base64url");
const recipient = JSON.stringify({ x: b64u("8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a"), d: b64u("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a") });
const bob = crypto.createPrivateKey({ key: { kty: "OKP", crv: "X25519", x: b64u("de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f"), d: b64u("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb") }, format: "jwk" });
const payload = Buffer.from(Array.from({ length: 1000 }, (_, i) => (i * 7 + 3) & 255));
const fixed = { eph: bob, dataKey: Buffer.alloc(32, 0x42), salt: Buffer.alloc(32, 0x17), wrapNonce: Buffer.alloc(12, 0x99) };
const sealed = seal(JSON.parse(recipient).x, payload, 300, fixed);
t("fixed sealed", () => sealed);
t("fixed opened", () => sha(open(recipient, sealed)) === sha(payload));
t("empty payload", () => open(recipient, seal(JSON.parse(recipient).x, Buffer.alloc(0), 64, fixed)).length);
// generated identities and keys
for (let i = 0; i < 5; i++) {
  t("generated " + i, () => {
    const id = newIdentity();
    const data = crypto.randomBytes(5000 + i * 333);
    const s = seal(JSON.parse(id).x, data, 1024);
    return [s.chunks.length, s.epk.length, open(id, s).equals(data)];
  });
}
// the wrong identity, a changed chunk, a swapped epk, a bad identity text
t("wrong identity", () => open(newIdentity(), sealed).length);
t("changed chunk", () => open(recipient, { ...sealed, chunks: [sealed.chunks[0], sealed.chunks[2], sealed.chunks[1], sealed.chunks[3]] }).length);
t("bad epk", () => open(recipient, { ...sealed, epk: "AAAA" }).length);
t("bad identity", () => open(JSON.stringify({ x: JSON.parse(recipient).x, d: b64u("00".repeat(32)) }), sealed).length);
t("not x25519", () => publicText(crypto.generateKeyPairSync("ed25519").publicKey));
