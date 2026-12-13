// fft.js + regression + jstat: forward / inverse FFTs of generated signals, least-squares fits (linear, polynomial,
// exponential, power, logarithmic) and distribution functions / descriptive statistics / matrix helpers.
import FFTNs from "fft.js";
import regressionNs from "regression";
import jstatNs from "jstat";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const FFT: any = (FFTNs as any).default ?? FFTNs, regression: any = (regressionNs as any).default ?? regressionNs, J: any = (jstatNs as any).jStat ?? (jstatNs as any).default?.jStat ?? jstatNs; const jStat: any = J.jStat ?? J;
let h = 171, acc = 0;
const fft = new FFT(4096), out = fft.createComplexArray(), back = fft.createComplexArray(), sig = new Array(4096);
for (let round = 0; round < 60; round++) {
  const f1 = 3 + rnd(200), f2 = 5 + rnd(400); for (let i = 0; i < 4096; i++) sig[i] = Math.sin(2 * Math.PI * f1 * i / 4096) + 0.5 * Math.cos(2 * Math.PI * f2 * i / 4096) + (rnd(100) - 50) / 500;
  fft.realTransform(out, sig); fft.completeSpectrum(out); let peak = 0, pm = 0; for (let i = 1; i < 2048; i++) { const m = out[2 * i] * out[2 * i] + out[2 * i + 1] * out[2 * i + 1]; if (m > pm) { pm = m; peak = i; } }
  fft.inverseTransform(back, out); let err = 0; for (let i = 0; i < 4096; i += 16) err += Math.abs(back[2 * i] - sig[i]);
  const cplx = fft.toComplexArray(sig), o2 = fft.createComplexArray(); fft.transform(o2, cplx); acc += peak + (err < 1e-6 ? 1 : 0) + (Math.round(o2[2 * peak]) & 7);
  const pts: number[][] = []; for (let i = 1; i <= 300; i++) pts.push([i / 10, 3 + 0.7 * i / 10 + (i / 40) ** 2 + (rnd(100) - 50) / 100]);
  const lin = regression.linear(pts), pol = regression.polynomial(pts, { order: 3, precision: 6 }), ex = regression.exponential(pts), pw = regression.power(pts, { precision: 4 }), lg = regression.logarithmic(pts);
  const xs = pts.map(p => p[1]), ys = pts.map(p => p[0]);
  const st = [jStat.mean(xs), jStat.median(xs), jStat.stdev(xs, true), jStat.variance(xs), jStat.skewness(xs), jStat.kurtosis(xs), jStat.quantiles(xs, [0.1, 0.5, 0.9])[2], jStat.corrcoeff(xs, ys), jStat.spearmancoeff(xs, ys), jStat.covariance(xs, ys), jStat.percentile(xs, 0.75), jStat.geomean(xs), jStat.meandev(xs), jStat.range(xs), jStat.sumsqerr(xs)];
  const d = [jStat.normal.pdf(0.3, 0, 1), jStat.normal.cdf(round / 30 - 1, 0, 1), jStat.normal.inv(0.975, 0, 1), jStat.studentt.cdf(1.5, 5 + round), jStat.studentt.inv(0.95, 10), jStat.chisquare.cdf(3, 4), jStat.beta.pdf(0.4, 2, 3), jStat.beta.cdf(0.4, 2, 3), jStat.gamma.cdf(2, 3, 1), jStat.binomial.pdf(3, 10, 0.4), jStat.poisson.cdf(4, 3), jStat.centralF.cdf(2, 5, 7), jStat.exponential.inv(0.5, 2), jStat.lognormal.pdf(1.5, 0, 1), jStat.weibull.cdf(1, 2, 3), jStat.gammafn(4.5), jStat.erf(0.5), jStat.betafn(2, 3), jStat.ttest(xs.slice(0, 50), 5, 2), jStat.ztest(4, 3, 2, 1)];
  const m = jStat([[2, 1, round + 1], [1, 3, 2], [1, 0, 4]]), inv = jStat.inv(m.toArray()), det = jStat.det(m.toArray()), mul = jStat.multiply(m.toArray(), inv), an = jStat.anovaftest(xs.slice(0, 20), xs.slice(20, 50), xs.slice(50, 90));
  h = hash(h, peak + ":" + lin.string + ":" + pol.string + ":" + ex.r2 + ":" + pw.string + ":" + lg.equation.join(",") + ":" + lin.predict(5)[1] + ":" + st.map(v => v.toFixed(6)).join(",") + ":" + d.map(v => v.toFixed(8)).join(",") + ":" + det.toFixed(6) + ":" + mul[1][1].toFixed(6) + ":" + an.toFixed(6));
}
console.log("acc", acc, "hash", h);
