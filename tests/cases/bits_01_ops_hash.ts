// Test bitwise operations: AND, OR, XOR, NOT, the three shifts and compound assignment, using them to compute hashes, pack flag bits, and handle boundaries beyond 32 bits and negative numbers.
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h;
}

function packFlags(read: boolean, write: boolean, exec: boolean): number {
  let flags = 0;
  if (read) flags |= 4;
  if (write) flags |= 2;
  if (exec) flags |= 1;
  return flags;
}

function popcount(n: number): number {
  let count = 0;
  let v = n >>> 0;
  while (v !== 0) {
    count += v & 1;
    v >>>= 1;
  }
  return count;
}

console.log("fnv", fnv1a(""), fnv1a("a"), fnv1a("hello world"), fnv1a("tsn"));
console.log("flags", packFlags(true, false, true), packFlags(true, true, true), packFlags(false, false, false));
console.log("and", 12 & 10, -1 & 255, 0xffffffff & 0xff, 5.9 & 3.2);
console.log("or", 12 | 3, -8 | 1, 1.5 | 0, -1.5 | 0, 4294967296 | 0, 4294967297 | 0);
console.log("xor", 5 ^ 1, -1 ^ 0, 0xf0f0 ^ 0x0ff0);
console.log("not", ~0, ~5, ~-1, ~1.9, ~4294967295);
console.log("shl", 1 << 4, 1 << 31, 1 << 32, 1 << 33, 3 << -1, -5 << 2);
console.log("shr", -16 >> 2, 16 >> 2, -1 >> 31, 2147483648 >> 1, 7 >> 33);
console.log("ushr", -1 >>> 0, -1 >>> 28, -16 >>> 2, 4294967295 >>> 31, 1 >>> 32);
console.log("edge", NaN | 0, Infinity | 0, -Infinity | 0, 1e21 | 0, -1e21 | 0, 2 ** 53 | 0, (2 ** 32 + 5) | 0, -(2 ** 31) | 0, (2 ** 31) | 0);
console.log("pop", popcount(0), popcount(255), popcount(-1), popcount(0x80000000), popcount(123456789));
let acc = 0xff;
acc &= 0x3c;
acc <<= 2;
acc ^= 0x11;
acc >>= 1;
console.log("compound", acc);
let mask = 0;
for (let bit = 0; bit < 32; bit += 5) mask |= 1 << bit;
console.log("mask", mask, mask >>> 0, (mask >>> 0).toString(16));
