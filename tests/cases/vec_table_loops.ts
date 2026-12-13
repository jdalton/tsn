// Table lookups in versioned loops (codegen/vecloop.rs): t[e] with e in [0, 255] is unchecked only when the
// table is long enough; otherwise the original loop keeps JS semantics (undefined reads, ignored writes).
function crcLike(t: Int32Array, d: Uint8Array): number {
  let c = -1;
  for (let i = 0; i < d.length; ++i) c = t[(c & 255) ^ d[i]] ^ (c >>> 8);
  return ~c >>> 0;
}
function histogram(d: Uint8Array, h: Uint32Array): void {
  h.fill(0);
  for (let i = 0; i < d.length; i++) h[d[i]]++;
}
function histDown(d: Uint8Array, h: Int16Array): number {
  let last = 0;
  for (let i = 0; i < d.length; i++) last = --h[d[i] & 15];
  return last;
}
const t = new Int32Array(256);
for (let i = 0; i < 256; ++i) {
  let c = i, k = 9;
  while (--k) c = ((c & 1) && -306674912) ^ (c >>> 1);
  t[i] = c;
}
const d = new Uint8Array(300);
for (let i = 0; i < d.length; i++) d[i] = (i * 151 + 7) & 255;
console.log(crcLike(t, d), crcLike(t.subarray(0, 128), d), crcLike(t, new Uint8Array(0)));
const h = new Uint32Array(256), hs = new Uint32Array(100);
histogram(d, h); histogram(d, hs);
console.log(h[0], h[7], h[255], Array.from(hs.subarray(0, 8)).join(), hs[99]);
const h16 = new Int16Array(16), h8 = new Int16Array(8);
console.log(histDown(d, h16), Array.from(h16).join(), histDown(d, h8), Array.from(h8).join());
