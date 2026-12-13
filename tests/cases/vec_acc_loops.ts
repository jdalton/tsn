// Accumulators in versioned typed-array loops (codegen/vecloop.rs): one range check before the loop replaces the
// per-write checks only when the whole loop provably stays in range; near 2^53 the original loop must run and
// keep exact double semantics.
function sum(d: Uint8Array, start: number): number {
  let s = start;
  for (let i = 0; i < d.length; i++) s += d[i];
  return s;
}
function sumSub(d: Int16Array, n: number): number {
  let s = 0, c = 0;
  for (let i = 0; i < n; i++) { s -= d[i]; if (d[i] > 0) c++; }
  return s * 1000 + c;
}
function sumWide(d: Uint32Array, start: number): number {
  let s = start;
  for (let i = 0; i < d.length; i++) s = s + d[i];
  return s;
}
const d = new Uint8Array(1000);
for (let i = 0; i < d.length; i++) d[i] = (i * 7919) & 255;
console.log(sum(d, 0), sum(d, -5e5), sum(d, 2 ** 50 - 100000), sum(d, 2 ** 53 - 10), sum(d, -(2 ** 52)), sum(d, 0.5));
const e = new Int16Array([-32768, 32767, 5, -5, 0, 1]);
console.log(sumSub(e, 6), sumSub(e, 3), sumSub(e, 0));
const w = new Uint32Array([4294967295, 4294967295, 4294967295, 1]);
console.log(sumWide(w, 0), sumWide(w, 2 ** 52), sumWide(w, 2 ** 53 - 2 ** 33), sumWide(w, -(2 ** 53)));
function sumInt(d: Uint8Array, start: number): number {
  let s = start | 0;
  if (start > 1e9) s = start;
  for (let i = 0; i < d.length; i++) s += d[i];
  return s;
}
console.log(sumInt(d, 0), sumInt(d, -7), sumInt(d, 2 ** 50 - 100000), sumInt(d, 2 ** 53 - 10), sumInt(d, 2 ** 50 - 127764), sumInt(d, 2 ** 50 - 127763));
