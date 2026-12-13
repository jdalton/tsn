// Integer-kind typed arrays: `syms[li++] = integer` (index with a side effect), `lf[i]++` reads/writes as integers; out-of-bounds writes are ignored, and the value of ++ is NaN;
// The value of chained assignment `li = lc = eb = 0` is the right-hand side (fflate's dflt)
const syms = new Int32Array(8);
const lf = new Uint16Array(4);
const u8 = new Uint8Array(3);
let li = 0, lc = 0, eb = 0;
for (let i = 0; i < 12; i++) {
  syms[li++] = 268435456 | (i << 18) | (i * 3);
  lf[i & 3]++;
  lc += 2;
  eb += i;
  if (li > 6) li = lc = eb = 0;
}
console.log(Array.from(syms).join(","), li, lc, eb);
console.log(Array.from(lf).join(","));
let k = 0;
for (let i = 0; i < 5; i++) {
  const a = u8[i]++;
  const b = ++u8[i % 3];
  u8[k++] = 250 + i * 3;
  console.log(a, b, k);
}
console.log(Array.from(u8).join(","), u8[7]++, --lf[9]);
