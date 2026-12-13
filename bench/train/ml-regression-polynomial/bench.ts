// ml-kmeans + ml-pca + ml-knn + ml-regression-polynomial + ml-distance (with ml-matrix underneath): clustering,
// principal components, nearest-neighbour classification, polynomial fits and distance functions over generated data.
import { kmeans } from "ml-kmeans";
import { PCA } from "ml-pca";
import KNNNs from "ml-knn";
import { PolynomialRegression } from "ml-regression-polynomial";
import { distance, similarity } from "ml-distance";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const KNN: any = (KNNNs as any).default ?? KNNNs;
const g = () => (rnd(1000) + rnd(1000) + rnd(1000) - 1500) / 500;
const f = (x: number) => Math.round(x * 1e6) / 1e6;
let h = 223, acc = 0;
for (let round = 0; round < 70; round++) {
  const k = 3 + round % 3, dim = 4 + round % 4, centers: number[][] = []; for (let c = 0; c < k; c++) centers.push(Array.from({ length: dim }, () => rnd(20) - 10));
  const X: number[][] = [], y: number[] = []; for (let i = 0; i < 420; i++) { const c = i % k; X.push(centers[c].map(v => v + g())); y.push(c); }
  const km = kmeans(X, k, { initialization: "kmeans++", seed: 42 + round, maxIterations: 50 }); let s = km.iterations + ":" + km.converged + ":" + km.clusters.slice(0, 30).join("") + ":" + km.centroids.map((c: any) => (c.centroid ?? c).map(f).join(",")).sort().join("|").length;
  const pca = new PCA(X, { scale: round % 2 == 0 }), ev = pca.getExplainedVariance(), proj = pca.predict(X.slice(0, 20), { nComponents: 2 }); s += ";" + ev.map(v => v.toFixed(5)).join(",") + ";" + f(Math.abs(proj.get(3, 0))) + ";" + pca.getEigenvalues().map(v => v.toFixed(3)).join(",") + ";" + f(Math.abs(pca.getLoadings().get(0, 1)));
  const knn = new KNN(X.slice(0, 300), y.slice(0, 300), { k: 3 + round % 4 }), pred = knn.predict(X.slice(300)); let right = 0; for (let i = 0; i < pred.length; i++) if (pred[i] === y[300 + i]) right++; s += ";" + right + "/" + pred.length;
  const xs: number[] = [], ys: number[] = []; for (let i = 0; i < 200; i++) { const x = i / 20 - 5; xs.push(x); ys.push(0.5 * x * x * x - 2 * x * x + x - 3 + g() * 0.2); } const reg = new PolynomialRegression(xs, ys, 2 + round % 4); s += ";" + reg.coefficients.map(c => c.toFixed(4)).join(",") + ";" + f(reg.predict(1.5)) + ";" + reg.toString(3) + ";" + f(reg.score(xs, ys).r2);
  let d = 0; for (let i = 0; i < 400; i++) { const a = X[i].map(Math.abs), b = X[(i * 7 + 1) % X.length].map(Math.abs); d += distance.euclidean(a, b) + distance.manhattan(a, b) + distance.chebyshev(a, b) + distance.canberra(a, b) + distance.minkowski(a, b, 3) + distance.czekanowski(a, b) + similarity.cosine(a, b) + similarity.tanimoto(a, b) + distance.jaccard(a, b) + distance.squaredEuclidean(a, b); } s += ";" + d.toFixed(4);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
