export {};
// % of integral doubles past 2^53 (an LCG), powers of two, signs, -0, and what stays fmod
const xs = [0, -0, 1, -1, 7, -7, 2147483647, -2147483648, 4294967296, 9007199254740992, 9007199254740994, -9007199254740994,
  2 ** 60 + 2 ** 10, -(2 ** 61), 2 ** 62 * 1.5, 2 ** 63, -(2 ** 63), 2 ** 70, 1e300, 5.5, -5.5, 0.1, Infinity, -Infinity, NaN];
const ys = [1, -1, 2, -2, 3, -3, 7, 1024, -1024, 2147483648, 4294967296, 4294967297, 2 ** 52, 2 ** 53, 2 ** 53 + 2, 2 ** 60, 0, -0, 0.5, 1.5, Infinity, NaN];
const out: string[] = [];
for (const x of xs) {
  const row: string[] = [];
  for (const y of ys) {
    const r = x % y;
    row.push(Object.is(r, -0) ? "-0" : String(r));
  }
  out.push(row.join(" "));
}
console.log(out.join("\n"));
let x = 12345, h = 0;
for (let i = 0; i < 100000; i++) {
  x = (x * 1103515245 + 12345) % 2147483648;
  h = (h + (x & 255)) % 1000003;
}
console.log(x, h);
let z = -12345;
for (let i = 0; i < 1000; i++) z = (z * 1103515245 - 12345) % 2147483647;
console.log(z);
function m(a: any, b: any) { return a % b; }
console.log(m(2 ** 61 + 2 ** 9, 1000), m(-(2 ** 61) - 2 ** 9, 1000), m(2 ** 61, -(2 ** 31)), m(-(2 ** 62), 3));
