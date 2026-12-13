// damerau-levenshtein: edit distance and similarity over generated word pairs (substitutions, transpositions, case, long strings).
import dl from "damerau-levenshtein";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const abc = "abcdefghij";
function word(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += abc[rnd(10)]; return s; }
function mutate(s: string): string { const a = s.split(""); const k = rnd(5); for (let i = 0; i < k && a.length > 1; i++) { const p = rnd(a.length - 1), r = rnd(4); if (r == 0) { const t = a[p]; a[p] = a[p + 1]; a[p + 1] = t; } else if (r == 1) a.splice(p, 1); else if (r == 2) a.splice(p, 0, abc[rnd(10)]); else a[p] = abc[rnd(10)]; } return a.join(""); }
let h = 1, acc = 0, sim = 0;
for (let i = 0; i < 40000; i++) { const a = word(3 + rnd(30)), b = rnd(3) ? mutate(a) : word(3 + rnd(30)); const r = dl(a, b); acc += r.steps; sim += r.similarity; h = (h * 31 + r.steps + r.relative * 1000 | 0) | 0; }
const big = dl(word(1500), word(1500));
console.log("acc", acc, "sim", sim.toFixed(6), "hash", h, big.steps, big.relative.toFixed(4), JSON.stringify(dl("hello", "hlelo")));
