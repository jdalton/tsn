// a loop over an array whose kind is found out when the loop is entered (ordinary array, integer typed array, float
// typed array), its elements used as integers: the same sums whatever the array is
const K = Uint32Array.from([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5]);
const W = new Uint32Array(8);
function mix(tbl: any, n: number): number {
  let h = 0x6a09e667 | 0;
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < 8; i++) {
      const t = (h + ((h >>> 7) | (h << 25)) + tbl[i] + W[i]) | 0;
      W[i] = (t ^ (t >>> 11)) >>> 0;
      h = (t + i) | 0;
    }
  }
  return h;
}
function total(xs: any): number { let s = 0; for (let i = 0; i < xs.length; i++) s = s + xs[i] * 2 + (xs[i] & 3); return s; }
function reset() { for (let i = 0; i < 8; i++) W[i] = i * 0x01010101; }
const srcs: [string, any][] = [
  ["u32", K], ["arr", Array.from(K)], ["i32", Int32Array.from(K)], ["u8", Uint8Array.from(K)], ["u8c", Uint8ClampedArray.from([300, -5, 1.5, 2.5, 7, 255, 0, 128])],
  ["i8", Int8Array.from(K)], ["i16", Int16Array.from(K)], ["u16", Uint16Array.from(K)], ["f64", Float64Array.from(K)], ["f32", Float32Array.from([1.5, -2.5, 3, 4, 5, 6, 7, 8])],
  ["frac", [1.5, 2, -0, 3, 4, 5, 6, 7]], ["mixed", [1, "2", 3, null, 5, undefined, 7, true]], ["hole", (() => { const a = [1, 2, 3, 4, 5, 6, 7, 8]; delete (a as any)[3]; return a; })()],
  ["big", [2 ** 52, 2 ** 53, -(2 ** 52), 4294967296, 4294967295, -1, 0, 1]], ["nan", Float64Array.from([NaN, Infinity, -Infinity, -0, 1, 2, 3, 4])],
];
for (const [name, a] of srcs) {
  reset();
  const h = mix(a, 50);
  console.log(name, h, W[0], W[7], total(a), Object.is(total([-0]), 0));
}
