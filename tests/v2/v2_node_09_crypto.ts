// node:crypto: digests, HMAC, randomness shapes (v2 built-in module)
import { createHash, createHmac, hash, randomBytes, randomUUID, randomInt, randomFillSync, timingSafeEqual, getRandomValues, getHashes } from "node:crypto";
import crypto from "node:crypto";

const algos = ["md5", "sha1", "sha224", "sha256", "sha384", "sha512", "SHA256", "RSA-SHA1", "sha-512"];
for (const a of algos) {
  console.log(a, createHash(a).update("hello world").digest("hex"));
  console.log(a, createHash(a).update("").digest("base64"));
}
// streaming in pieces across block boundaries gives the same digest
const big = "x".repeat(1000) + "héllo \u{1F600} wörld";
for (const a of ["md5", "sha1", "sha256", "sha512"]) {
  const h = createHash(a);
  for (let i = 0; i < big.length; i += 37) h.update(big.slice(i, i + 37));
  console.log(a, h.digest("hex") === createHash(a).update(big).digest("hex"));
}
console.log(createHash("sha256").update("abc").update(Buffer.from([1, 2, 3])).update(new Uint8Array([4, 5])).digest("hex"));
console.log(createHash("sha256").update("68656c6c6f", "hex").digest("hex"));
console.log(createHash("sha256").update("aGVsbG8=", "base64").digest("base64url"));
console.log(createHash("sha1").update("\ud800 lone").digest("hex"));
const d = createHash("md5").update("abc").digest();
console.log(Buffer.isBuffer(d), d.length, d.toString("hex"));
const h1 = createHash("sha256").update("part one ");
const h2 = h1.copy();
console.log(h1.update("A").digest("hex"));
console.log(h2.update("B").digest("hex"));
console.log(hash("sha1", "abc"), hash("md5", "abc", "base64"), hash("sha256", Buffer.from("abc")));

for (const a of ["md5", "sha1", "sha256", "sha384", "sha512"]) {
  console.log("hmac", a, createHmac(a, "key").update("The quick brown fox jumps over the lazy dog").digest("hex"));
  console.log("hmac long key", a, createHmac(a, "k".repeat(200)).update("data").digest("hex"));
  console.log("hmac bytes key", a, createHmac(a, Buffer.from([0, 1, 2, 255])).update("data").digest("base64"));
}
const hm = createHmac("sha256", "s");
hm.update("x");
console.log(hm.digest("hex"), JSON.stringify(hm.digest("hex")));

console.log(randomBytes(16).length, randomBytes(0).length, Buffer.isBuffer(randomBytes(4)));
const u = randomUUID();
console.log(u.length, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(u), u !== randomUUID());
let okInt = true;
for (let i = 0; i < 200; i++) {
  const r = randomInt(10);
  const s = randomInt(-5, 5);
  if (!(r >= 0 && r < 10 && Number.isInteger(r) && s >= -5 && s < 5)) okInt = false;
}
console.log("randomInt", okInt);
const fb = Buffer.alloc(8);
console.log(randomFillSync(fb) === fb, randomFillSync(new Uint8Array(4), 1, 2).length);
const z = new Uint8Array(10);
randomFillSync(z, 8);
console.log(z[0], z[7]);
const g = new Uint32Array(4);
console.log(getRandomValues(g) === g);
console.log(timingSafeEqual(Buffer.from("abc"), Buffer.from("abc")), timingSafeEqual(Buffer.from("abc"), Buffer.from("abd")));
console.log(getHashes().includes("sha256"), typeof crypto.createHash, crypto.randomUUID().length);
