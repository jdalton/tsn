// lib/js callbacks get (value, index, array): reduceRight / reduce callbacks that read their index and write a captured array
// (noble-curves FpInvertBatch; docs/bugs.md 12-06).
const P = 1000000007n;
function mul(a: bigint, b: bigint): bigint { return (a * b) % P; }
function pw(b: bigint, e: bigint): bigint { let r = 1n; b %= P; while (e > 0n) { if (e & 1n) r = mul(r, b); b = mul(b, b); e >>= 1n; } return r; }
function inv(a: bigint): bigint { return pw(a, P - 2n); }
function batch(nums: bigint[]): (bigint | undefined)[] {
  const inverted: (bigint | undefined)[] = [];
  for (let i = 0; i < nums.length; i++) inverted.push(undefined);
  const acc0 = nums.reduce((acc, num, i) => {
    if (num === 0n) return acc;
    inverted[i] = acc;
    return mul(acc, num);
  }, 1n);
  const ia = inv(acc0);
  nums.reduceRight((acc, num, i) => {
    if (num === 0n) return acc;
    inverted[i] = mul(acc, inverted[i]!);
    return mul(acc, num);
  }, ia);
  return inverted;
}
const xs: bigint[] = [];
for (let i = 1; i < 40; i++) xs.push(BigInt(i * 7919) % P);
xs[5] = 0n;
const r = batch(xs);
let ok = 0;
for (let i = 0; i < xs.length; i++) if (xs[i] !== 0n && mul(xs[i], r[i]!) === 1n) ok++;
console.log(ok, r[0], r[5], r[38]);
