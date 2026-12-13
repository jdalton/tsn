// Dot product of two Int32Arrays, accumulated as a JS number (n bytes = n / 4 elements).
function dot(a: Int32Array, b: Int32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function bench(n: number): void {
  const m = n >> 2, da = fillBytes(m, 4), db = fillBytes(m, 5);
  const a = new Int32Array(m), b = new Int32Array(m);
  for (let i = 0; i < m; i++) { a[i] = da[i] - 128; b[i] = (db[i] << 8) - 32768; }
  console.log("dot_i32", n, dot(a, b));
  timeit(n, n, () => dot(a, b) & 1023);
}
