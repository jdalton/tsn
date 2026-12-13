// js-tokens: tokenize generated JavaScript / JSX (templates, regexes vs division, comments, numbers, strings) and count
// tokens by type.
import jsTokens from "js-tokens";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function piece(): string { switch (rnd(16)) { case 0: return "/" + word() + "[a-z]+/gi"; case 1: return word() + " / " + rnd(9) + " / 2"; case 2: return "`" + word() + " ${" + word() + " + 1} " + word() + "`"; case 3: return "'" + word() + "\\'s'"; case 4: return "// " + word() + "\n"; case 5: return "/* " + word() + " */"; case 6: return "0x" + rnd(99999).toString(16) + " " + rnd(1000) / 7 + " 1e" + rnd(9) + " " + rnd(99) + "n"; case 7: return "<" + word() + " a={" + word() + "}>" + word() + "</" + word() + ">"; case 8: return "#" + word(); case 9: return "\"unterminated " + word() + "\n"; case 10: return "=> ?? ?. ... >>>= **"; default: return word() + "(" + word() + ", " + rnd(9) + ");"; } }
const counts = new Map<string, number>(); let h = 31, n = 0;
for (let i = 0; i < 12000; i++) {
  let src = ""; for (let j = 0; j < 3 + rnd(10); j++) src += piece() + (rnd(3) == 0 ? "\n" : " ");
  const jsx = rnd(3) == 0;
  for (const t of jsTokens(src, { jsx })) { counts.set(t.type, (counts.get(t.type) || 0) + 1); n++; h = hash(h, t.type[0] + t.value); }
  if (i % 1200 == 0) console.log(JSON.stringify([...jsTokens(src, { jsx })].slice(0, 6).map((t) => t.type + ":" + t.value)));
}
console.log("tokens", n, "hash", h);
console.log([...counts].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => k + "=" + v).join(" "));
