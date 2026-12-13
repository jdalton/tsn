// big.js: decimal arithmetic for money-like work: ledgers with rounding modes, amortisation schedules, square roots and
// powers at several precisions, comparisons and formatting.
import Big from "big.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 49, acc = 0;
Big.DP = 30;
for (let loan = 0; loan < 4; loan++) {
  const principal = new Big(50000 + rnd(450000)), rate = new Big(1 + rnd(900)).div(100).div(1200), n = 120 + rnd(240);
  const f = rate.plus(1).pow(n); const pay = principal.times(rate).times(f).div(f.minus(1)).round(2, Big.roundHalfUp);
  let bal = principal, interest = new Big(0);
  for (let m = 0; m < n && bal.gt(0); m++) { const it = bal.times(rate).round(2, Big.roundHalfEven); interest = interest.plus(it); bal = bal.plus(it).minus(pay); if (bal.lt(0)) bal = new Big(0); }
  h = hash(h, pay.toFixed(2) + interest.toFixed(2) + bal.toString());
}
const modes = [Big.roundDown, Big.roundHalfUp, Big.roundHalfEven, Big.roundUp];
let ledger = new Big("0");
for (let i = 0; i < 3000; i++) {
  const a = new Big(rnd(10000000) + "." + rnd(10000)), b = new Big((rnd(2) == 0 ? "-" : "") + rnd(100000) + "e-" + rnd(6)).plus("0.5");
  const p = a.times(b), q = a.div(b), s = a.minus(b).abs(), m = a.mod(b);
  ledger = ledger.plus(p.round(2, modes[i % 4])).minus(s.round(2));
  acc += a.cmp(b) + (q.gte(m) ? 1 : 0) + (p.eq(b.times(a)) ? 1 : 0) + s.e + q.c.length % 7 + (m.lt(0) ? 1 : 0);
  if (i % 8 == 0) h = hash(h, q.toFixed(6, modes[i % 4]) + p.toExponential(5) + s.toPrecision(9) + a.sqrt().round(8).toString() + q.prec(7).toNumber() + b.neg().toJSON() + q.round(i % 12, modes[(i >> 3) % 4]).valueOf());
}
Big.DP = 80;
h = hash(h, ledger.toFixed(2) + new Big(2).sqrt().toFixed(75) + new Big("1.000001").pow(500).toFixed(40) + new Big(1).div(7).toString() + new Big("0.1").plus("0.2").eq("0.3"));
console.log("acc", acc, "hash", h);
