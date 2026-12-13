// FAILS on v2: run: `new Function(code)` (ndarray builds its index functions from strings; code generation from strings is refused by design).
// ndarray: strided n-dimensional views over typed arrays: get / set, lo / hi / step / transpose / pick slicing, index arithmetic, filling, convolution-style loops over generated data.
import ndarray from "ndarray";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
let h = 1, acc = 0;
for (let r = 0; r < 8000; r++) {
  const W = 24 + rnd(8), H = 20 + rnd(8), D = 3;
  const a = ndarray(new Float64Array(W * H * D), [W, H, D]);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) a.set(x, y, z, rnd(1000) / 10);
  const t = a.transpose(2, 0, 1), s = a.lo(2, 2, 0).hi(W - 4, H - 4, D).step(2, 1, 1), p = a.pick(null, null, 1), q = a.pick(5, null, null);
  let sum = 0;
  for (let x = 1; x < W - 1; x++) for (let y = 1; y < H - 1; y++) sum += (p.get(x - 1, y) + p.get(x + 1, y) + p.get(x, y - 1) + p.get(x, y + 1) - 4 * p.get(x, y)) * (t.get(1, x, y) - q.get(y % q.shape[0], 0));
  const b = ndarray(new Int32Array(s.shape[0] * s.shape[1] * s.shape[2]), s.shape.slice());
  for (let i = 0; i < b.shape[0]; i++) for (let j = 0; j < b.shape[1]; j++) for (let k = 0; k < b.shape[2]; k++) b.set(i, j, k, Math.round(s.get(i, j, k)));
  acc += b.size + b.shape.length + (b.stride[0] | 0); h = (h * 31 + (sum * 1000 | 0) + b.get(1, 1, 1) + t.offset + s.offset) | 0;
  h = (h * 31 + a.index(3, 2, 1) + q.dimension) | 0; for (const c of JSON.stringify([a.shape, t.stride, s.shape, p.stride])) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
}
console.log("acc", acc, "hash", h);
