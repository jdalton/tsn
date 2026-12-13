// sprintf-js: format generated values through cached format strings: padding, precision, signs, hex / octal / binary / exponent,
// positional and named arguments, JSON and type conversions; vsprintf for table rows.
import { sprintf, vsprintf } from "sprintf-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fmts = ["%5d|%-8s|%08.3f", "%+d %x %X %o %b", "%10.4e %g %c", "%2$s %1$s %2$s", "%(user.name)s is %(user.age)d (%(score).1f%%)", "%'*10s|%'#-10s|", "%j %t %T", "%05u %.2s %v", "[%6.2f] [%-6d] [%6s]", "%s%s%s %% %i"];
let h = 62, bytes = 0;
for (let i = 0; i < 500000; i++) {
  const n = rnd(2000000) - 1000000, f = rnd(1000000) / 1000 - 500, w = word();
  let out: string;
  switch (i % 10) {
    case 0: out = sprintf(fmts[0], n, w, f); break;
    case 1: out = sprintf(fmts[1], n, n >>> 0, n >>> 8, n >>> 16, n & 255); break;
    case 2: out = sprintf(fmts[2], f * 1e6, f, 65 + (i % 26)); break;
    case 3: out = sprintf(fmts[3], w, word()); break;
    case 4: out = sprintf(fmts[4], { user: { name: w, age: i % 90 }, score: f / 10 }); break;
    case 5: out = sprintf(fmts[5], w, w); break;
    case 6: out = sprintf(fmts[6], { a: n, b: [w] }, n > 0, [1, 2]); break;
    case 7: out = sprintf(fmts[7], n, w, i % 2 == 0 ? f : w); break;
    case 8: out = vsprintf(fmts[8], [f, n % 1000, w]); break;
    default: out = vsprintf(fmts[9], [w, "-", word(), n]);
  }
  bytes += out.length; if (i % 4 == 0) h = hash(h, out);
}
let errs = 0;
for (const bad of ["%d", "%(x.y)s", "%q"]) { try { sprintf(bad, bad == "%d" ? "abc" : {}); } catch (e: any) { errs++; h = hash(h, e.message); } }
console.log("bytes", bytes, "errs", errs, "hash", h);
