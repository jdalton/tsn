// Padding edge cases: inputs of 55, 56, 63, 64, 65, and 128 bytes land exactly where 0x80 is padded and where blocks are completed.
import { createHash } from "crypto";

const sizes: number[] = [55, 56, 63, 64, 65, 128];
for (const n of sizes) {
  const text = "a".repeat(n);
  const sha256 = createHash("sha256").update(text).digest("hex");
  const sha1 = createHash("sha1").update(text).digest("hex");
  const md5 = createHash("md5").update(text).digest("hex");
  console.log(n + " 字节: " + sha256);
  console.log("   sha1 " + sha1);
  console.log("   md5  " + md5);
}
// Differing by a single byte, all three digests should differ
const a = createHash("md5").update("a".repeat(55)).digest("hex");
const b = createHash("md5").update("a".repeat(56)).digest("hex");
console.log(a === b, a.slice(0, 8), b.slice(0, 8));
