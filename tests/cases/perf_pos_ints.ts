// Positional integers (docs/int-fields.md, src/codegen/posint.rs): variables whose range cannot be proven but whose value is an integer and flows into an index or bitwise operation,
// stored as int64, with |x| <= 2^50 checked after writes. Within the normal range results match Node; pure accumulators are unaffected (past 2^53 they are computed as double as usual).

// 1. A bit-reading cursor (fflate's inflt): pos only increases, with increments from the data, so the range cannot be proven
const bits = (d: Uint8Array, p: number, m: number) => {
  const o = (p / 8) | 0;
  return ((d[o] | (d[o + 1] << 8)) >> (p & 7)) & m;
};
const fleb = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]);
type St = { p?: number; b?: number; z?: number; i: number };
function readAll(dat: Uint8Array, st: St, n: number): number {
  let pos = st.p || 0, bt = st.b ?? 0, sum = 0;
  const lim = st.z || dat.length * 8 - 32; // z is never written anywhere in the program: reads only ever get undefined
  let lpos = pos;
  for (let k = 0; k < n; k++, lpos = pos) {
    if (pos > lim) break;
    const sym = bits(dat, pos, 15) + 1;
    pos += 4;
    const b = fleb[sym]; // The index cannot be proven in bounds: reads that stop when out of bounds
    sum = (sum + bits(dat, pos, (1 << b) - 1)) | 0;
    pos += b;
    bt++;
  }
  st.p = lpos, st.b = bt;
  return sum;
}
const dat = new Uint8Array(4096);
let x = 7;
for (let i = 0; i < dat.length; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  dat[i] = (x >>> 16) & 255;
}
const st: St = { i: 0 };
let total = 0;
for (let r = 0; r < 5; r++) total = (total + readAll(dat, st, 1000)) | 0;
console.log("bits", total, st.p, st.b);

// 2. Chained assignment written into a field (st.q = q = ...)
type Q = { q?: number };
function step(s: Q, d: Uint8Array): number {
  let q = s.q || 0;
  q += d[q & 4095] & 7;
  s.q = q = q + 1;
  return d[q & 4095];
}
const qs: Q = {};
let acc2 = 0;
for (let i = 0; i < 2000; i++) acc2 += step(qs, dat);
console.log("chain", acc2, qs.q);

// 3. Pure accumulators: only arithmetic and output, not flowing into an index or bitwise operation. Past 2^53 they are computed as double like Node, without stopping
let stamp = 0;
let big = 0;
for (let i = 0; i < 1000; i++) {
  stamp += 1e13 + i;
  big = big * 3 + i;
}
console.log("acc", stamp, big, stamp / 1000);

// 4. Positional variables holding very large but in-range values: around 2^40 works as usual
let far = 1099511627776; // 2^40
const tab = new Int32Array(16);
for (let i = 0; i < 100; i++) {
  tab[far & 15] = i;
  far += tab[(far >> 2) & 15] + 3;
}
console.log("far", far, far & 0xffff, tab[3]);
