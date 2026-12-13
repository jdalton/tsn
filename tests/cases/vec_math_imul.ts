// Math.imul as an intrinsic (codegen/vecloop.rs): ToInt32 of both operands, product modulo 2^32, signed.
const xs = [0, -0, 1, -1, 3, 0.9, -0.9, 2.5, 65535, 65536, 2147483647, -2147483648, 2147483648, 4294967295, 4294967296,
  1e10, -1e10, 2 ** 53, 2 ** 60 + 12345, NaN, Infinity, -Infinity, 123456789, -987654321];
let h = 0;
for (const a of xs) {
  for (const b of xs) h = (Math.imul(h, 31) + Math.imul(a, b)) | 0;
}
console.log(h, Math.imul(-0, 5), Object.is(Math.imul(-1, 0), 0), Math.imul(0xffffffff, 5), Math.imul(2, 0x7fffffff));
let order = "";
const f = (s: string, v: number): number => { order += s; return v; };
console.log(Math.imul(f("a", 7), f("b", 6)), order);
const ia = new Int32Array([1, -2, 2147483647, -2147483648]);
let s = 0;
for (let i = 0; i < 6; i++) s = (s + Math.imul(ia[i], ia[i])) | 0; // ia[4], ia[5] are undefined -> 0
console.log(s);
