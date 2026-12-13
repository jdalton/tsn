// leven + fastest-levenshtein + string-similarity + slugify + camelcase: edit distances, similarity rankings, slugs and
// camel / Pascal case conversion. (bench/train/strings is this without camelcase.)
import leven from "leven";
import { distance, closest } from "fastest-levenshtein";
import stringSimilarity from "string-similarity";
import slugify from "slugify";
import camelCase from "camelcase";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const sy = ["ka", "to", "mi", "re", "sun", "lo", "pe", "tra", "vi", "no", "sch", "ex", "qu", "ar", "en", "ti", "ma", "do"];
function w(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += sy[rnd(sy.length)]; return s; }
function mutate(s: string): string { const k = rnd(s.length), c = String.fromCharCode(97 + rnd(26)); switch (rnd(3)) { case 0: return s.slice(0, k) + c + s.slice(k); case 1: return s.slice(0, k) + s.slice(k + 1); default: return s.slice(0, k) + c + s.slice(k + 1); } }
const dict: string[] = []; for (let i = 0; i < 400; i++) dict.push(w(2 + rnd(5)));
function phrase(): string { const seps = [" ", "-", "_", ".", "  ", " & ", "/"]; let s = ""; const n = 1 + rnd(6); for (let i = 0; i < n; i++) s += (i ? seps[rnd(seps.length)] : "") + (rnd(4) == 0 ? word().toUpperCase() : rnd(4) == 0 ? "Ünïcödé" + rnd(9) : rnd(5) == 0 ? "foo" + rnd(100) + "Bar" : word()); return s; }
let h = 123, acc = 0, same = 0;
for (let i = 0; i < 12000; i++) {
  let a = dict[rnd(dict.length)], b = a; const m = rnd(5); for (let k = 0; k < m; k++) b = mutate(b); if (rnd(4) == 0) b = dict[rnd(dict.length)];
  const d1 = leven(a, b), d2 = distance(a, b); if (d1 === d2) same++; acc += d1 + leven(a + a + b, b + a + b);
  if (i % 20 == 0) { const c = closest(b, dict), r = stringSimilarity.findBestMatch(b, dict.slice(0, 120)); h = hash(h, c + ":" + r.bestMatch.target + ":" + r.bestMatchIndex + ":" + r.bestMatch.rating.toFixed(6)); }
  acc += Math.round(stringSimilarity.compareTwoStrings(a + " " + word(), b + " " + word()) * 1000);
  const p = phrase();
  h = hash(h, slugify(p) + "|" + slugify(p, { lower: true, strict: true, replacement: "_" }) + "|" + slugify(p + " ♥ $ 100%", { remove: /[*+~.()'"!:@]/g, trim: false }) + "|" + camelCase(p) + "|" + camelCase(p, { pascalCase: true, preserveConsecutiveUppercase: true }) + "|" + camelCase([word(), p, "x-" + word()], { locale: false }));
}
console.log("acc", acc, "same", same, "hash", h);
