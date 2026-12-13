// Dot product of two Int32Arrays with int32 wrap-around (Math.imul, | 0) (n bytes = n / 4 elements).
function dot(a: Int32Array, b: Int32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s = (s + Math.imul(a[i], b[i])) | 0;
  return s;
}

function bench(n: number): void {
  const m = n >> 2, da = fillBytes(n, 4), db = fillBytes(n, 5);
  const a = new Int32Array(da.buffer), b = new Int32Array(db.buffer);
  console.log("dot_i32_imul", n, dot(a, b), m);
  timeit(n, n, () => dot(a, b) & 1023);
}
