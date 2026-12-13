// Out-of-bounds reads on typed arrays: == comparison honestly gives undefined, storing into a variable that is only used as-is stores it as-is, and bitwise operations treat it as 0 (fflate's lc, dopt).
const runs = (c: Uint8Array): number[] => {
  const out: number[] = [];
  let s = c.length;
  let cln = c[0], cls = 1;
  for (let i = 1; i <= s; ++i) {
    if (c[i] == cln && i != s) ++cls;
    else {
      out.push(cln, cls);
      cls = 1;
      cln = c[i];
    }
  }
  return out;
};
console.log(runs(new Uint8Array([1, 1, 2, 3, 3, 3])).join(","));
const a = new Uint16Array(2);
console.log(a[5] == a[7], a[0] == a[5], a[5] === undefined, a[1] != a[9]);
let last = a[0];
for (let j = 0; j < 4; j++) last = a[j];
console.log(last === undefined, String(last));
const deo = new Int32Array([65540, 131080, 131088]);
const lv = (l: number) => {
  const opt = deo[l - 1];
  const n = opt >> 13, c = opt & 8191;
  return [n, c, deo[l] | 1, ~deo[l + 5], 3 ^ deo[9]];
};
console.log(lv(2).join(","), lv(10).join(","));
let acc = 5;
acc |= deo[7];
acc <<= deo[8];
console.log(acc);
// Passed to a function that only does bitwise operations on the parameter: the undefined read out of bounds is treated as 0 (fflate's wbits(out, p, lct[clim[i]])).
const wb = (d: Uint8Array, p: number, v: number) => {
  v <<= p & 7;
  const o = (p / 8) | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
const outb = new Uint8Array(8);
const lct = new Uint8Array([3, 5, 7]);
const clim = new Uint8Array([2, 0, 9, 1]);
for (let i = 0; i < clim.length; ++i) wb(outb, 3 * i + 1, lct[clim[i]]);
const fl = new Float64Array([1.5]);
for (let i = 0; i < 3; ++i) wb(outb, 5 + i, fl[i * 2]);
console.log(outb.join(","));
