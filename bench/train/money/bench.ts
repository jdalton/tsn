// numeral + currency.js: format generated numbers with many numeral patterns (thousands, decimals, abbreviations, bytes,
// percentages, ordinals, time, exponent), unformat them back; ledger arithmetic, distribution and formatting with currency.js.
import numeral from "numeral";
import currency from "currency.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fmts = ["0,0", "0,0.00", "0.0a", "0.00b", "0.0 ib", "0.00%", "0o", "00:00:00", "0.00e+0", "$0,0.00", "(0,0.00)", "+0,0", "0[.]00", "0,0.[0000]", "000000", ".00", "0.0 a", "($ 0.00 a)"];
const euro = (v: any) => currency(v, { symbol: "€", separator: ".", decimal: ",", pattern: "# !", negativePattern: "-# !" });
const prec3 = (v: any) => currency(v, { precision: 3, symbol: "BD " });
let h = 83, bytes = 0, acc = 0;
let ledger = currency(0), eu = euro(0);
for (let i = 0; i < 40000; i++) {
  const x = (rnd(2000000000) - 500000000) / [1, 7, 100, 1000, 12345][rnd(5)] * (rnd(9) == 0 ? 1e6 : 1), f = fmts[i % fmts.length];
  const s = numeral(f.includes("%") ? x / 1e9 : f.includes("00:00") || f == "0o" ? Math.abs(Math.floor(x)) % 500000 : x).format(f); bytes += s.length; if (i % 4 == 0) h = hash(h, s);
  const u = numeral(s).value(); if (u !== null && Number.isFinite(u)) acc += Math.round(u) % 1000;
  if (i % 5 == 0) { const n = numeral(x / 1000).add(rnd(100)).multiply(1.1).subtract(0.1).divide(3); h = hash(h, n.format("0,0.000") + numeral(n.value()).difference(1000).toFixed(3)); }
  const amt = (rnd(2000000) - 400000) / 100;
  ledger = i % 3 == 0 ? ledger.subtract(amt) : ledger.add(amt); eu = eu.add(euro(amt).multiply(1.19));
  if (i % 6 == 0) { const c = currency(amt), parts = c.distribute(3 + rnd(5)); let sum = currency(0); for (const p of parts) sum = sum.add(p); if (sum.value !== c.value) acc++; h = hash(h, c.format() + parts[0].format() + c.dollars() + "." + c.cents() + euro(amt).format() + prec3(amt).divide(7).format() + currency("$1,234.56" + (i % 10)).intValue + currency(amt, { fromCents: false }).multiply(0.0725).toString()); }
}
console.log("bytes", bytes, "acc", acc, "hash", h, ledger.format(), eu.format());
