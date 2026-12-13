// TIR L1 batch 2: array element assignment (plain, compound, integer index, string +=) and writes of variables with an integer
// shadow (checked-integer trial, overflow fallback, -0) keep JavaScript's order and values.
const log: string[] = [];
function at(tag: string, a: number[]): number[] {
  log.push(tag);
  return a;
}
function ix(tag: string, i: number): number {
  log.push(tag);
  return i;
}
function val(tag: string, v: number): number {
  log.push(tag);
  return v;
}
const a = [1, 2, 3];
console.log((at("a", a)[ix("i", 1)] = val("v", 10)), a.join(","));
console.log((at("a", a)[ix("i", 2)] += val("v", 5)), (a[0] *= 7), (a[1] %= 3), (a[2] |= 64), a.join(","));
a[3] = 4;
for (let i = 0; i < a.length; i++) a[i] = a[i] * 2 + i;
console.log(a.join(","));
const s = ["x", "y"];
s[1] += "z";
s[0] += 3;
console.log(s.join(","));
// variables mixing integer and fractional values (shadowed), with trial arithmetic that overflows 2^53 or makes -0
let p = 1.5;
let q = 3;
for (let k = 0; k < 4; k++) {
  q = q * 1000003 + k;
  p = q % 7;
  p += q * 3;
}
console.log(q, p, Object.is(-0 * q, -0));
let h = 0.5;
let idx = 2;
for (let k = 0; k < 6; k++) {
  idx = (idx * 48271) % 2147483647;
  h = h + idx;
  idx += k;
}
console.log(idx, h);
let m = 9007199254740990;
m = m + 3;
let z = -1;
z = z * 0;
console.log(m, Object.is(z, -0));
console.log(log.join(" "));
