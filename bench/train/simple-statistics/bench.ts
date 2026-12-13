// simple-statistics: descriptive statistics, quantiles, regression, correlation, ckmeans clustering, a Bayesian classifier
// and a perceptron, distributions and sampling helpers over generated series.
import * as ss from "simple-statistics";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function gauss(): number { let s = 0; for (let i = 0; i < 6; i++) s += rnd(10001) / 10000; return s - 3; }
let h = 53, acc = 0;
const f = (x: number) => (Math.round(x * 1e6) / 1e6).toString();
for (let round = 0; round < 160; round++) {
  const xs: number[] = [], ys: number[] = [], pts: number[][] = [];
  for (let i = 0; i < 2000; i++) { const x = rnd(10000) / 100 + gauss(); xs.push(x); ys.push(3.5 * x - 20 + gauss() * (10 + round)); }
  for (let i = 0; i < 300; i++) { const c = rnd(3); pts.push([c * 10 + gauss(), c * -5 + gauss()]); }
  h = hash(h, [ss.mean(xs), ss.median(xs), ss.mode(xs.map(Math.round)), ss.variance(xs), ss.standardDeviation(ys), ss.sampleSkewness(ys), ss.sampleKurtosis(ys), ss.interquartileRange(xs), ss.medianAbsoluteDeviation(ys), ss.harmonicMean(xs.map((x) => Math.abs(x) + 1)), ss.geometricMean(xs.map((x) => Math.abs(x) + 1)), ss.rootMeanSquare(ys)].map(f).join());
  h = hash(h, ss.quantile(xs, [0.05, 0.25, 0.5, 0.75, 0.95]).map(f).join() + f(ss.quantileRank(xs, 50)) + ss.extent(ys).map(f).join() + f(ss.sum(xs)) + f(ss.sumSimple(ys)));
  const lr = ss.linearRegression(xs.map((x, i) => [x, ys[i]])), line = ss.linearRegressionLine(lr);
  h = hash(h, f(lr.m) + f(lr.b) + f(ss.rSquared(xs.map((x, i) => [x, ys[i]]), line)) + f(ss.sampleCorrelation(xs, ys)) + f(ss.sampleCovariance(xs, ys)) + f(ss.sampleRankCorrelation(xs.slice(0, 300), ys.slice(0, 300))) + f(ss.tTestTwoSample(xs.slice(0, 500), xs.slice(500, 1000), 0)!));
  const ck = ss.ckmeans(xs.slice(0, 600), 4), eq = ss.equalIntervalBreaks(xs, 5), jk = ss.jenks ? 0 : 0;
  acc += ck.map((c) => c.length).reduce((a, b) => a + b, jk) + eq.length + ss.chunk(xs, 7).length + ss.uniqueCountSorted(xs.map(Math.round).sort((a, b) => a - b)) + ss.bisect(Math.cos, 0, 3, 100, 1e-9) + ss.combinations([1, 2, 3, 4, 5, 6], 3).length + ss.permutationsHeap([1, 2, 3, 4, 5]).length;
  let cs = 0; const sh = ss.shuffle(xs.slice(0, 50), () => rnd(1000) / 1000), smp = ss.sample(xs, 20, () => rnd(1000) / 1000); for (const v of sh) cs += v; for (const v of smp) cs -= v;
  h = hash(h, f(cs) + f(ss.zScore(ys[5], ss.mean(ys), ss.standardDeviation(ys))) + f(ss.cumulativeStdNormalProbability(1.2)) + f(ss.probit(0.9)) + f(ss.erf(0.3)) + f(ss.gamma(4.5)) + f(ss.factorial(12)) + f(ss.poissonDistribution(3)[2]) + f(ss.binomialDistribution(10, 0.3)[3]) + f(ss.kernelDensityEstimation(xs.slice(0, 200))(50)));
  const nb = new ss.BayesianClassifier(); for (let i = 0; i < 200; i++) nb.train({ w: word(), parity: i % 2 }, ["a", "b", "c"][i % 3]);
  h = hash(h, JSON.stringify(Object.keys(nb.score({ w: "alpha", parity: 1 })).sort()));
  const pc = new ss.PerceptronModel(); for (let i = 0; i < 300; i++) pc.train([pts[i][0] > 5 ? 1 : 0, pts[i][1] < -2 ? 1 : 0], pts[i][0] > 5 ? 1 : 0); acc += pc.predict([1, 0])! + pc.predict([0, 1])!;
}
console.log("acc", f(acc), "hash", h);
