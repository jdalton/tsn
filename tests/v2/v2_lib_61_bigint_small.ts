// One-word BigInts against Node: every operator over the edge values of a word and both signs (the one-word paths of
// rt/tsn2_big.h and their borders with the multi-word ones), BigInt(number), BigInt.asIntN / asUintN, 64-bit elements.
const E: bigint[] = [];
for (const b of [0n, 1n, 2n, 3n, 7n, 255n, (1n << 31n) - 1n, 1n << 31n, (1n << 32n) - 1n, 1n << 32n, (1n << 32n) + 1n, (1n << 53n) - 1n, 1n << 53n,
  (1n << 63n) - 1n, 1n << 63n, (1n << 63n) + 1n, (1n << 64n) - 2n, (1n << 64n) - 1n, 1n << 64n, (1n << 64n) + 1n, (1n << 65n) - 1n, (1n << 127n) - 1n, 1n << 128n,
  0x123456789abcdef0n, 0xfedcba9876543210n, 0xdeadbeefn]) { E.push(b); if (b) E.push(-b); }
const K = (1n << 61n) - 1n;
let h = 5n, n = 0;
function mix(r: bigint): void { h = (h * 131n + (r < 0n ? 1n - r - r : r + r)) % K; n++; }
function err(f: () => unknown): string { try { f(); return "no error"; } catch (e) { return (e as Error).name + ": " + (e as Error).message; } }
for (const a of E) {
  for (const b of E) {
    mix(a + b); mix(a - b); mix(a * b); mix(a & b); mix(a | b); mix(a ^ b);
    if (b !== 0n) { const q = a / b, r = a % b; if (q * b + r !== a) console.log("identity", a, b); mix(q); mix(r); }
    mix(a < b ? 1n : 0n); mix(a <= b ? 1n : 0n); mix(a === b ? 1n : 0n); mix(a == b ? 1n : 0n);
  }
  for (let s = 0n; s <= 130n; s += s < 4n || (s > 28n && s < 36n) || (s > 60n && s < 68n) || s > 124n ? 1n : 7n) { mix(a << s); mix(a >> s); mix(a << -s); mix(a >> -s); }
  mix(-a); mix(~a); let c = a; c++; mix(c); c--; c--; mix(c);
  for (const bits of [0, 1, 2, 31, 32, 33, 52, 53, 63, 64, 65, 96, 127, 128, 129, 200]) { mix(BigInt.asUintN(bits, a)); mix(BigInt.asIntN(bits, a)); }
}
console.log("operators", n, h.toString(36));
console.log(err(() => 1n / 0n), "|", err(() => 1n % 0n), "|", err(() => (1n << 64n) / 0n), "|", err(() => BigInt.asUintN(-1, 1n)), "|", err(() => BigInt.asIntN(2 ** 53, 1n)));
// results that are an operand must stay that value
{ const a = 12345n, z = 0n; const r1 = a + z, r2 = a - z, r3 = a % 99999n, r4 = a << z, r5 = BigInt.asUintN(64, a), r6 = BigInt.asIntN(64, a);
  console.log(r1, r2, r3, r4, r5, r6, a, r1 === a, typeof r5); }
// BigInt(number)
for (const d of [0, -0, 1, -1, 255, 2 ** 31, -(2 ** 31), 2 ** 32 - 1, 2 ** 32, 2 ** 53 - 1, 2 ** 53, -(2 ** 53), 2 ** 63, 2 ** 64 - 2048, 2 ** 64, 2 ** 64 + 4096, -(2 ** 64), 2 ** 100, 1e21, -1e21, 1.7976931348623157e308,
  4294967296.5, 0.5, NaN, Infinity, -Infinity]) console.log(d, err(() => console.log(BigInt(d).toString(), BigInt(d) === BigInt(String(Number.isInteger(d) ? BigInt.asIntN(2000, BigInt(d)) : 0)))));
console.log(BigInt(true), BigInt(false), BigInt("0x10"), BigInt(" 12 "), err(() => BigInt("1.5")), err(() => BigInt(undefined as any)), BigInt(7n));
// 64-bit elements
{
  const u = new BigUint64Array(4), s = new BigInt64Array(u.buffer);
  const vals = [0n, 1n, -1n, (1n << 63n) - 1n, 1n << 63n, (1n << 64n) - 1n, 1n << 64n, -(1n << 63n), -(1n << 63n) - 1n, 0x123456789abcdef0n, -0x123456789abcdef0n, (1n << 100n) + 5n];
  for (const v of vals) { u[0] = v; s[1] = v; console.log(v.toString(16), u[0].toString(16), s[0].toString(16), u[1].toString(16), s[1].toString(16)); }
  const dv = new DataView(new ArrayBuffer(16));
  dv.setBigUint64(0, 0xfedcba9876543210n); dv.setBigInt64(8, -2n, true);
  console.log(dv.getBigUint64(0).toString(16), dv.getBigInt64(0).toString(16), dv.getBigUint64(0, true).toString(16), dv.getBigInt64(8, true), dv.getBigUint64(8, true).toString(16));
}
// 64-bit arithmetic the usual way: FNV-1a, xorshift, a counter
{
  const MASK = (1n << 64n) - 1n;
  let f = 0xcbf29ce484222325n;
  for (const ch of "one-word BigInts") { f ^= BigInt(ch.charCodeAt(0)); f = (f * 0x100000001b3n) & MASK; }
  let x = 0x9e3779b97f4a7c15n, acc = 0n;
  for (let i = 0; i < 2000; i++) { x ^= x >> 12n; x ^= (x << 25n) & MASK; x ^= x >> 27n; acc = BigInt.asUintN(64, acc + x * 0x2545f4914f6cdd1dn); }
  let c = 0n, sum = 0n;
  for (let i = 0; i < 5000; i++) { c += 1n; if (c % 3n === 0n) sum += c; else if (c % 7n === 0n) sum -= c * c; }
  console.log(f.toString(16), acc.toString(16), BigInt.asIntN(64, acc), c, sum);
}
