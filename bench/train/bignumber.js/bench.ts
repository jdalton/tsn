// bignumber.js: arbitrary-precision decimal arithmetic: factorials, pi by Machin's formula, square roots and powers, a
// compound-interest ledger, base conversion, rounding modes and formatting of generated amounts.
import BigNumber from "bignumber.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 28, acc = 0;
let f = new BigNumber(1);
for (let i = 2; i <= 400; i++) f = f.times(i);
h = hash(h, f.toFixed().slice(0, 60) + f.e + f.sd());
BigNumber.config({ DECIMAL_PLACES: 60, ROUNDING_MODE: BigNumber.ROUND_HALF_EVEN });
function arctanInv(x: number): BigNumber { const x2 = new BigNumber(x).times(x); let term = new BigNumber(1).div(x), sum = term; for (let k = 3; k < 120; k += 2) { term = term.div(x2); sum = (k & 2) ? sum.minus(term.div(k)) : sum.plus(term.div(k)); } return sum; }
const pi = arctanInv(5).times(16).minus(arctanInv(239).times(4));
h = hash(h, pi.toFixed(50) + new BigNumber(2).sqrt().toFixed(55) + new BigNumber("1.0000001").pow(1000).toPrecision(40));
let bal = new BigNumber("1000.00");
for (let m = 0; m < 3000; m++) { bal = bal.times("1.00417").plus(rnd(500)).minus(new BigNumber(rnd(40000)).div(100)).decimalPlaces(2, m % 9); if (bal.isNegative()) bal = bal.abs(); }
h = hash(h, bal.toFormat(2));
const modes = [0, 1, 2, 3, 4, 5, 6, 7, 8];
for (let i = 0; i < 30000; i++) {
  const a = new BigNumber(rnd(1000000000) + "." + rnd(1000000)), b = new BigNumber((rnd(2) == 0 ? "-" : "") + rnd(100000) + "e-" + rnd(8)).plus("1.5");
  const s = a.plus(b), p = a.times(b), q = a.div(b), r = a.mod(b);
  acc += s.comparedTo(p)! + (q.gt(r) ? 1 : 0) + q.integerValue(BigNumber.ROUND_FLOOR).mod(7).toNumber() + p.dp()! % 5 + (a.isInteger() ? 1 : 0);
  if (i % 6 == 0) h = hash(h, q.toFixed(8, modes[i % 9] as any) + p.toExponential(6) + s.toString(16 + (i % 21)) + a.toFormat(3) + r.toPrecision(9) + b.negated().abs().sqrt().toFixed(12) + q.toFraction(1000).join("/"));
}
const big = new BigNumber("123456789012345678901234567890.123456789"), hex = new BigNumber("ff.8", 16);
h = hash(h, big.toString(36) + hex.toString(2) + BigNumber.max(1, "2.5", big).toFixed() + BigNumber.sum(1, 2, "3.3").toString() + new BigNumber("0.1").plus("0.2").eq("0.3"));
console.log("acc", acc, "hash", h);
