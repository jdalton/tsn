// crypto.hkdfSync / hkdf (RFC 5869 vectors, every argument form, the errors) and crypto.diffieHellman of two KeyObjects
// (X25519 and ECDH P-256 of fixed and of generated keys, both sides agree; the errors).
import * as crypto from "node:crypto";

const t = (name: string, f: () => unknown) => {
  try {
    const r = f();
    console.log(name, r instanceof ArrayBuffer ? "ArrayBuffer " + Buffer.from(r).toString("hex") : Buffer.isBuffer(r) ? "Buffer " + r.toString("hex") : r);
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", e.code);
  }
};
const hex = (s: string) => Buffer.from(s, "hex");
// RFC 5869 A.1, A.2 (long), A.3 (no salt, no info)
t("A.1", () => crypto.hkdfSync("sha256", hex("0b".repeat(22)), hex("000102030405060708090a0b0c"), hex("f0f1f2f3f4f5f6f7f8f9"), 42));
const r = (a: number, b: number) => Buffer.from(Array.from({ length: b - a + 1 }, (_, i) => a + i));
t("A.2", () => crypto.hkdfSync("sha256", r(0, 0x4f), r(0x60, 0xaf), r(0xb0, 0xff), 82));
t("A.3", () => crypto.hkdfSync("sha256", hex("0b".repeat(22)), "", "", 42));
t("A.4 sha1", () => crypto.hkdfSync("sha1", hex("0b".repeat(11)), hex("000102030405060708090a0b0c"), hex("f0f1f2f3f4f5f6f7f8f9"), 42));
t("strings", () => crypto.hkdfSync("sha512", "key", "salt", "info", 100));
t("key object", () => crypto.hkdfSync("SHA384", crypto.createSecretKey(Buffer.from("key")), new Uint8Array([1, 2, 3]).buffer as any, new DataView(new ArrayBuffer(4)), 5));
t("empty", () => crypto.hkdfSync("sha384", "", "", "", 4));
t("zero length", () => crypto.hkdfSync("sha384", "k", "s", "i", 0));
t("max", () => (crypto.hkdfSync("sha256", "k", "s", "i", 255 * 32) as ArrayBuffer).byteLength);
t("too long", () => crypto.hkdfSync("sha256", "k", "s", "i", 255 * 32 + 1));
t("bad digest", () => crypto.hkdfSync("nope", "k", "s", "i", 4));
t("digest type", () => crypto.hkdfSync(1 as any, "k", "s", "i", 4));
t("ikm type", () => crypto.hkdfSync("sha256", 5 as any, "s", "i", 4));
t("salt type", () => crypto.hkdfSync("sha256", "k", null as any, "i", 4));
t("info big", () => crypto.hkdfSync("sha256", "k", "s", Buffer.alloc(1025), 4));
t("len type", () => crypto.hkdfSync("sha256", "k", "s", "i", "4" as any));
t("len frac", () => crypto.hkdfSync("sha256", "k", "s", "i", 1.5));
t("len neg", () => crypto.hkdfSync("sha256", "k", "s", "i", -1));
t("public ikm", () => crypto.hkdfSync("sha256", crypto.generateKeyPairSync("x25519").publicKey, "s", "i", 4));

// X25519: RFC 7748 6.1 (Alice's and Bob's keys, PKCS#8 / SPKI DER around the raw 32 bytes)
const xPriv = (raw: string) => crypto.createPrivateKey({ key: Buffer.concat([hex("302e020100300506032b656e04220420"), hex(raw)]), format: "der", type: "pkcs8" });
const alice = xPriv("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a");
const bob = xPriv("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb");
t("x25519 a", () => crypto.diffieHellman({ privateKey: alice, publicKey: crypto.createPublicKey(bob) }));
t("x25519 b", () => crypto.diffieHellman({ privateKey: bob, publicKey: crypto.createPublicKey(alice) }));
t("x25519 private as public", () => crypto.diffieHellman({ privateKey: bob, publicKey: alice }));
const g1 = crypto.generateKeyPairSync("x25519"), g2 = crypto.generateKeyPairSync("x25519");
const s1 = crypto.diffieHellman({ privateKey: g1.privateKey, publicKey: g2.publicKey }), s2 = crypto.diffieHellman({ privateKey: g2.privateKey, publicKey: g1.publicKey });
console.log("generated x25519 agree", s1.length, s1.equals(s2));
const e1 = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" }), e2 = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const p1 = crypto.diffieHellman({ privateKey: e1.privateKey, publicKey: e2.publicKey }), p2 = crypto.diffieHellman({ privateKey: e2.privateKey, publicKey: e1.publicKey });
console.log("generated p256 agree", p1.length, p1.equals(p2));
const ed = crypto.generateKeyPairSync("ed25519");
t("ed25519", () => crypto.diffieHellman({ privateKey: ed.privateKey, publicKey: ed.publicKey }));
t("mixed", () => crypto.diffieHellman({ privateKey: alice, publicKey: e1.publicKey }));
t("public as private", () => crypto.diffieHellman({ privateKey: g1.publicKey, publicKey: g2.publicKey }));
t("secret", () => crypto.diffieHellman({ privateKey: alice, publicKey: crypto.createSecretKey(Buffer.alloc(32)) }));
t("not a key", () => crypto.diffieHellman({ privateKey: alice, publicKey: 5 as any }));
t("no public key", () => crypto.diffieHellman({ privateKey: alice } as any));
t("bad callback", () => (crypto.diffieHellman as any)({ privateKey: alice, publicKey: bob }, 5));
const pem = alice.export({ type: "pkcs8", format: "pem" }), pubPem = crypto.createPublicKey(bob).export({ type: "spki", format: "pem" });
t("pem strings", () => crypto.diffieHellman({ privateKey: pem as any, publicKey: pubPem as any }));
t("der objects", () => crypto.diffieHellman({ privateKey: { key: alice.export({ type: "pkcs8", format: "der" }), format: "der", type: "pkcs8" } as any, publicKey: { key: crypto.createPublicKey(bob).export({ type: "spki", format: "der" }), format: "der", type: "spki" } as any }));
(crypto.diffieHellman as any)({ privateKey: alice, publicKey: bob }, (err: any, secret: Buffer) => console.log("dh callback", err, secret.toString("hex")));
t("no options", () => crypto.diffieHellman(null as any));

crypto.hkdf("sha256", "key", "salt", "info", 16, (err, key) => {
  console.log("hkdf callback", err, Buffer.from(key).toString("hex"));
});
t("hkdf no callback", () => crypto.hkdf("sha256", "key", "salt", "info", 16, undefined as any));
console.log("sync end");
