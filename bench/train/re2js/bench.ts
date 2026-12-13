// re2js: the RE2 regular-expression engine in JavaScript (linear time, no backtracking): compile patterns, match, find
// all, groups and named groups, replace and split over generated log-like text.
import { RE2JS } from "re2js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const pats = ["(\\d{4})-(\\d{2})-(\\d{2})", "(?P<user>[a-z]+)@(?P<host>[a-z]+\\.(?:com|org|net))", "\\b(?:GET|POST|PUT) (/[\\w/.-]*)(?:\\?(\\S+))?", "(?i)error|warn(?:ing)?|fatal", "\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b", "([a-z]+)=(\"[^\"]*\"|\\S+)", "^\\s*#.*$", "(a+)+b|x*y*z", "\\p{Lu}\\p{Ll}+", "[^\\x00-\\x7F]+"].map((p, i) => RE2JS.compile(p, i == 6 ? RE2JS.MULTILINE : 0));
function line(): string { const k = rnd(6); return k == 0 ? "20" + (10 + rnd(15)) + "-0" + (1 + rnd(9)) + "-" + (10 + rnd(18)) + " " + ["ERROR", "Warning", "info", "FATAL"][rnd(4)] + " " + word() + " failed for " + word() + "@" + word() + ".org" : k == 1 ? ["GET", "POST", "PUT"][rnd(3)] + " /" + word() + "/" + word() + ".html?" + word() + "=" + rnd(99) + " from " + rnd(256) + "." + rnd(256) + "." + rnd(256) + "." + rnd(256) : k == 2 ? word() + "=" + rnd(999) + " " + word() + "=\"" + word() + " " + word() + "\" " + word() + "=true" : k == 3 ? "  # " + word() + " comment" : k == 4 ? "aaaaaaaaaaaaaaaaaaaaaaaa" + word() + " Xyz Abc é中文 Ünï" : "Hello " + word()[0].toUpperCase() + word().slice(1) + " xxyyzz " + word(); }
let h = 233, found = 0;
for (let i = 0; i < 4500; i++) {
  const text = line() + "\n" + line() + "\n" + line(); let s = "";
  for (let p = 0; p < pats.length; p++) { const m = pats[p].matcher(text); let n = 0; while (m.find()) { n++; if (n < 4) { s += m.group() + "@" + m.start(); for (let g = 1; g <= m.groupCount(); g++) s += "," + m.group(g); } } found += n; s += "|" + n; }
  const m1 = pats[1].matcher(text); if (m1.find()) s += m1.group("user") + "/" + m1.group("host");
  s += pats[0].matcher(text).replaceAll("$3.$2.$1") + pats[5].matcher(text).replaceFirst("<$1>") + pats[3].split(text).length + pats[4].matches("10.0.0." + (i % 300)) + RE2JS.matches("[a-z]+\\d*", word() + i) + RE2JS.quote("a.b*c" + i);
  h = hash(h, s);
}
console.log("found", found, "hash", h);
