// tsn-env: TSN2_GC_OLD_MIN=2M TSN2_GC_NURSERY=128K
// Young ranges that are one block each (a large buffer bumped on its own): the minor sweep frees or keeps the block from its
// header, and the card clear skips a large raw block alone in its range. Buffers dropped at once, buffers kept (old) and
// written again, arrays of references (not raw) of the same size kept beside them.
let sum = 0;
const kept: Uint8Array[] = [];
const refs: object[][] = [];
for (let i = 0; i < 400; i++) {
  const n = 65536 + (i % 7) * 4096;
  const b = new Uint8Array(n);
  b[0] = i & 255; b[n - 1] = (i * 3) & 255;
  sum += b[0] + b[n - 1];
  if (i % 9 === 0) kept.push(b);
  if (i % 50 === 0) { const r: object[] = new Array(9000); for (let k = 0; k < r.length; k++) r[k] = { k, s: "r" + k }; refs.push(r); }
  const small: number[][] = [];
  for (let k = 0; k < 200; k++) small.push([k, i]);
  sum += small.length;
}
for (let j = 0; j < 3; j++) {
  for (const b of kept) { b[100] = (b[100] + 1) & 255; sum += b[100] + b[0]; }
  for (const r of refs) { r[j * 10] = { k: -j, s: "new" + j }; }
  const junk: string[] = [];
  for (let k = 0; k < 20000; k++) junk.push("j" + k);
  sum += junk.length;
}
let rs = 0;
for (const r of refs) for (let k = 0; k < r.length; k += 997) rs += (r[k] as { k: number; s: string }).s.length;
console.log(sum, kept.length, refs.length, rs);
