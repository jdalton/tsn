// crypto.randomBytes: length and type are correct; two calls differ; usable as a Buffer
import { randomBytes, createHash } from "node:crypto";
const a = randomBytes(16);
const b = randomBytes(16);
console.log(a.length, b.length, a instanceof Buffer, Buffer.isBuffer(a), a.equals(b), a.toString("hex").length, a.toString("base64").length);
console.log(randomBytes(0).length, randomBytes(1).length, randomBytes(1000).length, randomBytes(3.9).length);
// In a large random block, all kinds of byte values appear
const big = randomBytes(8192);
const seen = new Uint8Array(256);
for (const x of big) seen[x] = 1;
console.log(seen.reduce((s, v) => s + v, 0) > 200, big.some((v) => v > 127), big.some((v) => v < 128));
// A random hex identifier
function token(n: number): string {
  return randomBytes(n).toString("hex");
}
const t1 = token(8);
const t2 = token(8);
console.log(t1.length, t2.length, t1 !== t2, /^[0-9a-f]{16}$/.test(t1));
console.log(createHash("sha256").update(a.toString("hex")).digest("hex").length);
try {
  randomBytes(-1);
} catch (e) {
  console.log(e instanceof RangeError, (e as Error).message);
}
