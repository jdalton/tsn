// fraction.js: exact rational arithmetic: harmonic sums, continued fractions, parsing of decimals with repeating parts and
// mixed numbers, gcd / lcm, powers, rounding, simplification and formatting.
import Fraction from "fraction.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 50, acc = 0;
let hsum = new Fraction(0);
for (let k = 1; k <= 400; k++) hsum = hsum.add(new Fraction(1, k));
h = hash(h, hsum.toFraction().slice(0, 80) + hsum.toString(30));
for (let i = 0; i < 60000; i++) {
  const a = new Fraction(rnd(2000) - 1000, 1 + rnd(999)), b = new Fraction(1 + rnd(500), 1 + rnd(500));
  const s = a.add(b), d = a.sub(b), m = a.mul(b), q = a.div(b), p = b.pow(i % 5)!, r = a.mod(b);
  acc += s.compare(m) + (q.equals(a.mul(b.inverse())) ? 1 : 0) + Number(d.abs().floor().valueOf()) % 7 + (r.lt(b) ? 1 : 0) + Number(a.gcd(b).mul(1000).round().valueOf()) % 11 + Number(m.ceil(2).valueOf() > 0);
  if (i % 6 == 0) {
    const txt = [(rnd(100) / 8).toString(), rnd(50) + "." + rnd(10) + "(" + (1 + rnd(98)) + ")", rnd(9) + " " + (1 + rnd(7)) + "/8", rnd(1000) + "/" + (1 + rnd(1000)), "-" + rnd(100) + ":" + (1 + rnd(60))][i % 5];
    const f = new Fraction(txt);
    h = hash(h, txt + "=" + f.toFraction(true) + "|" + f.toString() + "|" + f.toContinued().join(",") + "|" + s.simplify(0.001).toFraction() + "|" + q.toLatex() + "|" + p.round(3).toString() + "|" + a.lcm(b).toString());
  }
}
let x = new Fraction(1);
for (let i = 0; i < 40; i++) x = new Fraction(1).add(new Fraction(1).div(x.add(1)));
h = hash(h, x.toFraction() + " ~ " + x.valueOf());
let errs = 0; try { new Fraction(1, 0); } catch (e: any) { errs++; h = hash(h, e.message); } try { new Fraction("abc"); } catch (e: any) { errs++; h = hash(h, e.message); }
console.log("acc", acc, "errs", errs, "hash", h);
