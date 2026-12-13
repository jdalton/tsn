// Integer-specialized functions (int_specs in src/codegen/ints.rs): when there are non-number parameters, number parameters are passed as integers and the rest as-is;
// A const arrow function inside a function (a closure with an environment, fflate dflt's hsh) also has an integer version lami_N. Results must match Node.

// 1. Top level: array parameter + number parameter (fflate's bits)
const bits = (d: Uint8Array, p: number, m: number) => {
  const o = (p / 8) | 0;
  return ((d[o] | (d[o + 1] << 8)) >> (p & 7)) & m;
};
const dat = new Uint8Array(1024);
let x = 99;
for (let i = 0; i < dat.length; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  dat[i] = (x >>> 16) & 255;
}
let s1 = 0;
for (let p = 0; p < 8000; p += 3) s1 = (s1 + bits(dat, p, 511)) | 0;
console.log("bits", s1);

// String parameter + number parameter, where some call arguments are not integers (takes the double version)
function pick(s: string, i: number): number {
  return s.charCodeAt(i & 7) ^ i;
}
let s2 = 0;
for (let i = 0; i < 100; i++) s2 += pick("abcdefgh", i);
console.log("pick", s2, pick("abcdefgh", 2.5), pick("xy", 9));

// 2. A closure inside a function: reads outer variables (dat, shift amount, mask)
function hashAll(d: Uint8Array, lvl: number): number {
  const bs1 = Math.ceil(lvl / 3), bs2 = 2 * bs1, msk = (1 << (lvl + 4)) - 1;
  const hsh = (i: number) => (d[i] ^ (d[i + 1] << bs1) ^ (d[i + 2] << bs2)) & msk;
  let acc = 0;
  for (let i = 0; i + 2 < d.length; i++) acc = (acc * 31 + hsh(i)) | 0;
  // Out-of-bounds reads: d[i+1], d[i+2] are undefined, treated as 0 in bitwise operations
  acc ^= hsh(d.length - 1);
  return acc;
}
console.log("hsh", hashAll(dat, 6), hashAll(dat, 9));

// The closure's parameter is sometimes given a non-integer: cannot take the integer version
function mixed(n: number): number {
  const k = n & 3;
  const f = (a: number, b: number) => (a + b * k) | 0;
  let r = 0;
  for (let i = 0; i < n; i++) r = f(r, i);
  return r + f(0.5, 1.25);
}
console.log("mixed", mixed(50));

// The closure may throw: the exception check at the call site must not be lost
function thrower(lim: number): string {
  const chk = (i: number) => {
    if (i > lim) throw new Error("over " + i);
    return i * 2;
  };
  let t = 0;
  try {
    for (let i = 0; i < 100; i++) t += chk(i);
  } catch (e) {
    return (e as Error).message + " " + t;
  }
  return "none " + t;
}
console.log(thrower(10), thrower(1000));
