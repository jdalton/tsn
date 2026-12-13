// decimal.js: arbitrary-precision arithmetic with transcendental functions: exp / ln / log / pow / sqrt / cbrt, trigonometry,
// series sums at several precisions, rounding modes and formatting of generated values.
import Decimal from "decimal.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 29, acc = 0;
Decimal.set({ precision: 60 });
let e = new Decimal(0), term = new Decimal(1);
for (let k = 1; k < 60; k++) { e = e.plus(term); term = term.div(k); }
h = hash(h, e.toFixed(55) + Decimal.exp(1).toFixed(55) + Decimal.acos(-1).toFixed(55) + new Decimal(2).ln().toFixed(50) + new Decimal(10).log(3).toFixed(40));
Decimal.set({ precision: 30 });
for (let i = 0; i < 1200; i++) {
  const x = new Decimal(rnd(100000)).div(1000).plus("0.001"), y = new Decimal(rnd(2000) - 1000).div(100);
  const a = x.sqrt().plus(x.cbrt()).times(y.abs().plus(1).ln()), b = x.pow(y.div(100)), c = y.sin().pow(2).plus(y.cos().pow(2)), d = Decimal.atan2(y, x).plus(y.div(40).tanh());
  acc += a.cmp(b) + (c.minus(1).abs().lt("1e-25") ? 1 : 0) + d.toDP(3).times(1000).mod(7).toNumber() + x.exp().e + x.log(10).floor().toNumber();
  if (i % 4 == 0) h = hash(h, a.toFixed(20) + b.toSD(18).toString() + d.toExponential(12) + x.toFraction(500).join("/") + y.toHex() + a.toDP(4, i % 9 as any).toString() + x.toNearest("0.05").toString());
}
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_EVEN });
let bal = new Decimal("2500.00");
for (let m = 0; m < 20000; m++) { bal = bal.times("1.0003").plus(rnd(300)).minus(new Decimal(rnd(30000)).div(100)).toDP(2); if (bal.isNeg()) bal = bal.neg(); acc += bal.mod(3).toNumber() | 0; }
h = hash(h, bal.toString() + Decimal.max(1, "2.5", bal).toString() + Decimal.hypot(3, 4, "12").toString() + new Decimal("0.1").plus("0.2").eq("0.3") + new Decimal("1e-7").toString() + new Decimal(255).toBinary() + new Decimal("-1.5").round().toString());
console.log("acc", acc, "hash", h);
