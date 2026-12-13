// complex.js: complex arithmetic over generated values: Mandelbrot and Julia iterations, polynomial roots by Durand-Kerner,
// a discrete Fourier transform, and the elementary functions (exp, log, pow, sqrt, trig, hyperbolic, inverse) with parsing.
import Complex from "complex.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: number) => (Math.abs(x) < 1e-9 ? "0" : Number.isFinite(x) ? x.toPrecision(8) : String(x));
const cs = (z: any) => f(z.re) + "," + f(z.im);
let h = 116, inside = 0, acc = 0;
for (let y = 0; y < 70; y++) for (let x = 0; x < 110; x++) { const c = new Complex(-2.2 + x * 0.03, -1.05 + y * 0.03); let z = Complex.ZERO, n = 0; while (n < 60 && z.abs() <= 2) { z = z.mul(z).add(c); n++; } if (n == 60) inside++; acc += n; }
const jc = new Complex("-0.8+0.156i"); for (let i = 0; i < 4000; i++) { let z = new Complex(rnd(3000) / 1000 - 1.5, rnd(3000) / 1000 - 1.5), n = 0; while (n < 40 && z.abs() < 2) { z = z.pow(2).add(jc); n++; } acc += n; }
for (let i = 0; i < 1500; i++) {
  const deg = 3 + rnd(5), coef: any[] = []; for (let k = 0; k <= deg; k++) coef.push(new Complex(rnd(200) / 10 - 10, k == deg ? 0 : rnd(100) / 10 - 5)); coef[deg] = Complex.ONE;
  const ev = (z: any) => { let r = Complex.ZERO; for (let k = deg; k >= 0; k--) r = r.mul(z).add(coef[k]); return r; };
  let roots: any[] = []; for (let k = 0; k < deg; k++) roots.push(new Complex(0.4, 0.9).pow(k));
  for (let it = 0; it < 60; it++) roots = roots.map((r, k) => { let d = Complex.ONE; for (let j = 0; j < deg; j++) if (j != k) d = d.mul(r.sub(roots[j])); return r.sub(ev(r).div(d)); });
  let resid = 0; for (const r of roots) resid += ev(r).abs(); if (resid < 1e-6) acc++;
  const z = new Complex(rnd(400) / 100 - 2, rnd(400) / 100 - 2), w = new Complex({ abs: 1 + rnd(100) / 50, arg: rnd(628) / 100 });
  h = hash(h, cs(z.exp()) + cs(z.add(3).log()) + cs(z.pow(w)) + cs(z.sqrt()) + cs(z.sin()) + cs(z.cosh()) + cs(z.atan()) + cs(z.inverse()) + cs(z.conjugate().neg()) + f(z.arg()) + cs(w.asinh()) + cs(z.tan()) + z.round(2).toString() + cs(new Complex(z.toString())) + z.equals(z.mul(w).div(w)) + cs(w.acos()) + w.floor(1).toVector().join(";"));
}
const N = 512, sig: any[] = []; for (let i = 0; i < N; i++) sig.push(new Complex(Math.sin(i * 0.2) + rnd(100) / 500, 0));
for (let k = 0; k < N; k += 4) { let s = Complex.ZERO; for (let n = 0; n < N; n++) s = s.add(sig[n].mul(Complex.I.mul(-2 * Math.PI * k * n / N).exp())); h = hash(h, f(s.abs())); }
console.log("inside", inside, "acc", acc, "hash", h, new Complex("3+4i").abs(), Complex.E.pow(Complex.I.mul(Complex.PI)).round(9).toString());
