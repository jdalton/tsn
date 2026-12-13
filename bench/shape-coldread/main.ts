// The two fflate patterns behind the w-fuzzfix2 inflate/deflate regression (docs/REPORT-intkinds.md), shape-only (no main.go).
// 1. inflt: `st.p = pos = e * 8` where e is built from const names and a direct call: the product is bounded (codegen/kbound.rs),
//    so the field stays Int and pos / the bit readers' parameters stay int64.
// 2. dflt: `pos = wblk(out, pos, …)` where wblk's return value is F64 under the strict rules (`p += w * 2`, w unbounded): pos reads
//    it with a check and transfers to the F64 copy on failure (codegen/coldread.rs), so pos and wbits' parameter stay int64.
type St = { p?: number; b?: number };
const shft = (p: number) => ((p + 7) / 8) | 0;
const bits = (d: Uint8Array, p: number, m: number) => {
  const o = (p / 8) | 0;
  return ((d[o] | (d[o + 1] << 8)) >> (p & 7)) & m;
};
function inflt(dat: Uint8Array, st: St): number {
  let pos = st.p || 0, acc = 0;
  const tbts = dat.length * 8;
  while (pos + 24 < tbts) {
    const t = bits(dat, pos, 3);
    pos += 3;
    if (!t) {
      const s = shft(pos) + 4, l = dat[s - 4] & 3, e = s + l;
      st.p = pos = e * 8;
      continue;
    }
    acc += bits(dat, pos, 255);
    pos += 8;
  }
  st.p = pos;
  return acc;
}
const wbits = (d: Uint8Array, p: number, v: number) => {
  v <<= p & 7;
  const o = (p / 8) | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
const wblk = (out: Uint8Array, p: number, n: number, w: number) => {
  for (let i = 0; i < n; ++i) {
    wbits(out, p, i & 3);
    p += w * 2;
  }
  return p;
};
function dflt(out: Uint8Array, n: number, w: number): number {
  let pos = 0;
  for (let k = 0; k < 4; ++k) pos = wblk(out, pos, n, w);
  return pos;
}
const out = new Uint8Array(4096);
const W = [1, 2].length - 1;
console.log(dflt(out, 100, W), inflt(out, {}), dflt(out, 10, W * 3));
