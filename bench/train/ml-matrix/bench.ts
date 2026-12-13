// ml-matrix: dense linear algebra over generated matrices: products, transposes, inverses, determinants, LU / QR / Cholesky /
// SVD / eigenvalue decompositions, least-squares solves, pseudo-inverse, statistics per row / column and views.
import { Matrix, inverse, solve, determinant, pseudoInverse, LuDecomposition, QrDecomposition, CholeskyDecomposition, SingularValueDecomposition, EigenvalueDecomposition, covariance, correlation } from "ml-matrix";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function mat(r: number, c: number): Matrix { const m = new Matrix(r, c); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) m.set(i, j, (rnd(2000) - 1000) / 100); return m; }
const f = (x: number) => (Math.abs(x) < 1e-9 ? "0" : x.toPrecision(6));
const sig = (m: any) => { let s = 0, t = 0; const a = m.to1DArray ? m.to1DArray() : m; for (let i = 0; i < a.length; i++) { s += Math.abs(a[i]); t += a[i] * ((i % 7) + 1); } return f(s) + "/" + f(t); };
let h = 100, acc = 0;
for (let i = 0; i < 500; i++) {
  const n = 4 + rnd(14), A = mat(n, n), B = mat(n, 3), T = mat(n + 5, n);
  for (let k = 0; k < n; k++) A.set(k, k, A.get(k, k) + 25);
  const inv = inverse(A), x = solve(A, B), resid = A.mmul(x).sub(B).norm("frobenius"), idn = A.mmul(inv).sub(Matrix.eye(n)).norm("max");
  if (resid < 1e-8) acc++; if (idn < 1e-8) acc++;
  const lu = new LuDecomposition(A), qr = new QrDecomposition(T), sym = A.mmul(A.transpose()), ch = new CholeskyDecomposition(sym), svd = new SingularValueDecomposition(T, { autoTranspose: true }), eig = new EigenvalueDecomposition(sym);
  const ls = qr.solve(mat(n + 5, 2)), pinv = pseudoInverse(T);
  h = hash(h, f(determinant(A)) + f(lu.determinant) + sig(x) + sig(ls) + sig(svd.diagonal) + svd.rank + f(svd.condition) + f(eig.realEigenvalues.reduce((a: number, b: number) => a + b, 0)) + (ch.isPositiveDefinite() ? "pd" : "npd") + f(pinv.mmul(T).trace()) + (qr.isFullRank() ? "fr" : "-"));
  const C = T.clone().scaleColumns().center("column"), cov = covariance(T), cor = correlation(T);
  h = hash(h, sig(C.mean("column")) + sig(T.standardDeviation("row")) + sig(cov.diag()) + f(cor.max()) + f(T.kroneckerProduct(Matrix.ones(2, 1)).sum()) + sig(T.subMatrix(1, 3, 0, 2).pow(2).sqrt()) + sig(T.selection([0, 2], [1, 0])) + T.maxIndex().join(",") + sig(Matrix.columnVector(T.getColumn(1)).transpose().mmul(T.getColumnVector(0))));
  acc += T.rows * T.columns + (A.isSquare() ? 1 : 0) + (sym.isSymmetric() ? 1 : 0);
}
console.log("acc", acc, "hash", h);
