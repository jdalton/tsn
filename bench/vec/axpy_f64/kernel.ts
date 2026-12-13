// y[i] = x[i] * k + c over Float64Arrays (n bytes = n / 8 elements).
function axpy(x: Float64Array, y: Float64Array, k: number, c: number): void {
  for (let i = 0; i < x.length; i++) y[i] = x[i] * k + c;
}

function bench(n: number): void {
  const m = n >> 3, d = fillBytes(m, 3);
  const x = new Float64Array(m), y = new Float64Array(m);
  for (let i = 0; i < m; i++) x[i] = d[i] / 7;
  axpy(x, y, 1.5, 0.25);
  let s = 0;
  for (let i = 0; i < m; i++) s += y[i];
  console.log("axpy_f64", n, s, y[0], y[m - 1]);
  timeit(n, n, () => { axpy(x, y, 1.5, 0.25); return y[m >> 1]; });
}
