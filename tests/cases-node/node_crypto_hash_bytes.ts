// createHash over bytes and strings: update(Buffer / Uint8Array / DataView), digest() without an encoding (a Buffer),
// every algorithm tsn has (md5, sha1, sha224, sha256, sha384, sha512), block-boundary lengths, chunked feeding, copy(),
// strings with lone surrogates (hashed as U+FFFD), input encodings, digest encodings.
import { createHash } from "node:crypto";

const algos = ["md5", "sha1", "sha224", "sha256", "sha384", "sha512"];
const bytes = new Uint8Array(1000);
let seed = 7;
for (let i = 0; i < bytes.length; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; bytes[i] = seed & 255; }
const buf = Buffer.from(bytes);

for (const a of algos) {
  const lens = [0, 1, 55, 56, 63, 64, 65, 111, 112, 127, 128, 129, 1000];
  const out: string[] = [];
  for (const n of lens) out.push(createHash(a).update(buf.subarray(0, n)).digest("hex").slice(0, 16));
  console.log(a, out.join(" "));
  // the same bytes as a Uint8Array, fed in uneven chunks
  const h = createHash(a);
  for (let i = 0; i < bytes.length; ) { const k = Math.min(1 + (i % 97), bytes.length - i); h.update(bytes.subarray(i, i + k)); i += k; }
  const whole = createHash(a).update(buf).digest("hex");
  console.log(a, "chunks", h.digest("hex") === whole, whole);
  // digest() without an encoding is a Buffer
  const d = createHash(a).update("abc").digest();
  console.log(a, "buffer", d.length, d.toString("hex"), createHash(a).update("abc").digest("base64"), createHash(a).update("abc").digest("base64url"));
}

// a DataView over part of a buffer
const dv = new DataView(bytes.buffer, 10, 100);
console.log("dataview", createHash("sha256").update(dv).digest("hex") === createHash("sha256").update(buf.subarray(10, 110)).digest("hex"));

// strings: multi-byte, emoji, lone surrogates (U+FFFD), mixing strings and bytes
const s = "héllo 日本語 😀 \ud800 x \udc00";
console.log("str", createHash("sha256").update(s).digest("hex"), createHash("md5").update(s, "utf8").digest("hex"));
console.log("mixed", createHash("sha1").update("ab").update(Buffer.from("cd")).update("ef").digest("hex") === createHash("sha1").update("abcdef").digest("hex"));
console.log("latin1", createHash("sha256").update("ÿþ", "latin1").digest("hex"));
console.log("hexin", createHash("sha256").update("deadbeef", "hex").digest("hex"));
console.log("b64in", createHash("md5").update("aGVsbG8=", "base64").digest("hex"));
console.log("binaryout", createHash("md5").update("x").digest("binary").length);

// copy(): continue two ways from the same state
const base = createHash("sha512").update("prefix-");
const c = base.copy();
console.log("copy", base.update("a").digest("hex").slice(0, 32), c.update("b").digest("hex").slice(0, 32));

// a long input (several MB) through both paths
const big = "0123456789abcdef".repeat(300000);
console.log("big", createHash("sha256").update(big).digest("hex"), createHash("sha1").update(Buffer.from(big)).digest("hex"), createHash("md5").update(big).digest("hex"));

// using a Hash after digest throws
const used = createHash("md5");
used.digest("hex");
try { used.update("x"); console.log("no throw"); } catch (e) { console.log("threw", (e as Error).message); }
