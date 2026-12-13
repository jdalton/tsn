// parse-duration: generated duration strings (units, abbreviations, decimals, negatives, ISO-ish, separators) parsed into
// milliseconds and into other output units.
import parse from "parse-duration";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const units = ["ns", "us", "µs", "ms", "s", "sec", "m", "min", "mins", "h", "hr", "hours", "d", "day", "days", "w", "wk", "week", "b", "mo", "month", "y", "yr", "years"];
function dur(): string { let s = rnd(8) == 0 ? "-" : ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) s += (i ? [" ", "", ", ", " and "][rnd(4)] : "") + (rnd(4) == 0 ? (rnd(1000) / 10).toString() : rnd(5) == 0 ? rnd(100000).toLocaleString("en-US") : String(rnd(500))) + (rnd(3) == 0 ? " " : "") + units[rnd(units.length)]; if (rnd(10) == 0) s += " garbage"; if (rnd(12) == 0) s = String(rnd(1e6)); return s; }
let h = 41, nulls = 0;
for (let i = 0; i < 80000; i++) {
  const d = dur(), fmt = ["ms", "s", "m", "h", "d"][rnd(5)] as any;
  const v = parse(d, fmt);
  if (v == null) nulls++;
  h = hash(h, String(v));
  if (i % 8000 == 0) console.log(JSON.stringify(d), fmt, v);
}
console.log("nulls", nulls, "hash", h);
