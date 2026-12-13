// jexl: an expression language evaluated against generated contexts: arithmetic, comparisons, ternaries, property paths,
// collection filters, transforms, custom binary operators and functions; compiled expressions are reused.
import jexlNs from "jexl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const base: any = (jexlNs as any).default ?? jexlNs, jexl = new base.Jexl();
jexl.addTransform("upper", (s: string) => String(s).toUpperCase()); jexl.addTransform("split", (s: string, c: string) => String(s).split(c)); jexl.addTransform("len", (x: any) => (x == null ? 0 : x.length)); jexl.addTransform("round", (x: number, d: number) => Number(x.toFixed(d ?? 0))); jexl.addTransform("sum", (xs: number[]) => xs.reduce((a, b) => a + b, 0)); jexl.addFunction("max", (...a: number[]) => Math.max(...a)); jexl.addFunction("clamp", (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x)));
jexl.addBinaryOp("_=", 20, (a: string, b: string) => String(a).toLowerCase() === String(b).toLowerCase()); jexl.addBinaryOp("<>", 20, (a: any, b: any) => a != b); jexl.addUnaryOp("~", (x: number) => Math.floor(x));
const exprs = ["age * 2 + (score / 3) - 1", "name.first + ' ' + name.last|upper", "age > 30 ? 'senior' : (age > 20 ? 'adult' : 'junior')", "items[.price > 20]|len", "items[.qty >= 2 && .price < 60][0].name", "tags|len > 1 && 'alpha' in tags", "score|round(1) + max(age, 40, items|len)", "name.first _= 'ALPHA' || name.last <> 'beta'", "{total: items[0].price * items[0].qty, who: name.first}.total|round(2)", "[age, score, items|len]|sum % 7", "~(score ^ 2 / 100) == clamp(age, 18, 65) // 2", "missing.deep.path || 'fallback'", "items[.name == 'none'][0].price > 0 ? 1 : 0", "'" + words.slice(0, 5).join(",") + "'|split(',')[age % 5]", "!active && age <= 40 || score >= 50"];
const compiled = exprs.map(e => jexl.compile(e));
let h = 208, acc = 0;
for (let i = 0; i < 40000; i++) {
  const items = []; const n = 1 + rnd(5); for (let k = 0; k < n; k++) items.push({ name: word(), price: rnd(10000) / 100, qty: 1 + rnd(4) });
  const ctx = { age: 15 + rnd(60), score: rnd(10000) / 100, active: rnd(2) == 0, name: { first: word(), last: word() }, tags: [word(), word(), word()].slice(rnd(3)), items };
  const k = i % exprs.length, v = i % 3 == 0 ? jexl.evalSync(exprs[k], ctx) : compiled[k].evalSync(ctx), w = compiled[(k + 5) % exprs.length].evalSync(ctx);
  acc += typeof v == "number" ? Math.round(v) & 15 : String(v).length; h = hash(h, String(v) + "|" + String(w));
}
let bad = 0; for (const e of ["age +", "items[.price >", "name..first", "1 ? 2", "foo(|"]) { try { jexl.evalSync(e, {}); } catch (x: any) { bad++; h = hash(h, String(x.message).slice(0, 40)); } }
console.log("acc", acc, "bad", bad, "hash", h);
