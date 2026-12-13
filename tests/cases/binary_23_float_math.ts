// Float32Array / Float64Array: vector operations, statistics.
function dot(a: Float64Array, b: Float64Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
function scale(a: Float64Array, k: number): Float64Array {
  return a.map((x) => x * k);
}
function norm(a: Float64Array): number {
  return Math.sqrt(dot(a, a));
}
const u = new Float64Array([3, 4]);
const v = new Float64Array([1, 2]);
console.log(dot(u, v), norm(u), scale(u, 0.5).join(","), norm(scale(u, 2)));
// Single-precision accumulation error differs from double precision.
const f32 = new Float32Array(1);
const f64 = new Float64Array(1);
for (let i = 0; i < 10; i++) {
  f32[0] += 0.1;
  f64[0] += 0.1;
}
console.log(f32[0], f64[0], f32[0] === f64[0]);
// Rotating a 3D point around the Z axis (like a vertex buffer in a small animation).
const points = new Float32Array([1, 0, 0, 0, 1, 0, 1, 1, 1]);
function rotateZ(pts: Float32Array, angle: number): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i];
    const y = pts[i + 1];
    pts[i] = x * c - y * s;
    pts[i + 1] = x * s + y * c;
  }
}
rotateZ(points, Math.PI / 2);
console.log(points.map((p) => Math.round(p * 1000) / 1000).join(" "));
// Mean, variance, min/max.
function stats(xs: Float64Array): string {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (const x of xs) {
    if (x < min) min = x;
    if (x > max) max = x;
    sum += x;
  }
  const mean = sum / xs.length;
  let sq = 0;
  for (const x of xs) sq += (x - mean) * (x - mean);
  return `${min} ${max} ${mean} ${(sq / xs.length).toFixed(4)}`;
}
console.log(stats(new Float64Array([2, 4, 4, 4, 5, 5, 7, 9])), stats(new Float64Array([1.5])));
// Special values.
const sp = new Float64Array([NaN, Infinity, -Infinity, -0, 5e-324, 1.7976931348623157e308]);
console.log(sp.join(" "), sp[0] === sp[0], 1 / sp[3], sp[4] > 0);
const sp32 = new Float32Array([NaN, 1e39, -1e39, 1e-46, 3.4028234663852886e38]);
console.log(sp32.join(" "));
// Accumulation across integer kinds: prefix sums.
const counts = new Int32Array([5, -3, 10, 2]);
const prefix = new Int32Array(counts.length + 1);
for (let i = 0; i < counts.length; i++) prefix[i + 1] = prefix[i] + counts[i];
console.log(prefix.join(","), prefix[4] - prefix[1]);
