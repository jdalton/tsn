// change-case: convert generated identifiers and phrases between camel, pascal, snake, kebab, constant, dot, path, sentence,
// title-ish (capital), train and no-case, with options (locale off, custom delimiters, prefix / suffix characters), and split.
import { camelCase, pascalCase, snakeCase, kebabCase, constantCase, dotCase, pathCase, sentenceCase, capitalCase, trainCase, noCase, pascalSnakeCase, split, splitSeparateNumbers } from "change-case";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function ident(): string {
  let s = ""; const n = 2 + rnd(4);
  const style = rnd(7);
  for (let i = 0; i < n; i++) { const w = rnd(9) == 0 ? "XML" : rnd(9) == 0 ? "v" + rnd(20) : rnd(12) == 0 ? "größe" : word();
    s += style == 0 ? (i ? w[0].toUpperCase() + w.slice(1) : w) : style == 1 ? (i ? "_" : "") + w : style == 2 ? (i ? "-" : "") + w : style == 3 ? (i ? " " : "") + w[0].toUpperCase() + w.slice(1) : style == 4 ? (i ? "_" : "") + w.toUpperCase() : style == 5 ? (i ? "." : "") + w : (i ? "/" : "__") + w + (i == n - 1 ? "$" : ""); }
  return s;
}
const fns = [camelCase, pascalCase, snakeCase, kebabCase, constantCase, dotCase, pathCase, sentenceCase, capitalCase, trainCase, noCase, pascalSnakeCase];
let h = 60, bytes = 0, parts = 0;
for (let i = 0; i < 25000; i++) {
  const id = ident();
  for (let k = 0; k < fns.length; k++) { const out = fns[k](id); bytes += out.length; if ((i + k) % 5 == 0) h = hash(h, out); }
  h = hash(h, camelCase(id, { mergeAmbiguousCharacters: true, locale: false }) + snakeCase(id, { delimiter: "__", prefixCharacters: "_", suffixCharacters: "$" }) + kebabCase(id, { separateNumbers: true }));
  parts += split(id).length + splitSeparateNumbers(id).length;
}
console.log("bytes", bytes, "parts", parts, "hash", h);
