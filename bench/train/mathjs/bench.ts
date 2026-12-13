// mathjs: parse and evaluate generated expressions (numbers, matrices, units, complex, BigNumber, fractions), symbolic
// simplify and derivative, compile once / evaluate many, and matrix decompositions.
import { create, all } from "mathjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const math: any = create(all, {}), big: any = create(all, { number: "BigNumber", precision: 40 });
const vars = ["x", "y", "z"], fns = ["sin", "cos", "sqrt", "abs", "log", "exp"], ops = ["+", "-", "*", "/", "^"];
function expr(d: number): string { const k = rnd(d > 3 ? 2 : 7); if (k == 0) return String(1 + rnd(20)); if (k == 1) return vars[rnd(3)]; if (k == 2) return fns[rnd(fns.length)] + "(" + expr(d + 1) + ")"; if (k == 3) return "(" + expr(d + 1) + ")"; const o = ops[rnd(5)]; return expr(d + 1) + " " + o + " " + (o == "^" ? String(1 + rnd(3)) : expr(d + 1)); }
const f = (v: any) => typeof v == "number" ? (Number.isFinite(v) ? v.toPrecision(10) : String(v)) : math.format(v, { precision: 10 });
let h = 240, acc = 0;
for (let i = 0; i < 420; i++) {
  const e = expr(0), node = math.parse(e), code = node.compile(); let s = node.toString() + "|" + node.toTex().length;
  for (let k = 0; k < 6; k++) s += "|" + f(code.evaluate({ x: 0.5 + k, y: 2 + k / 3, z: 1.25 }));
  if (i % 3 == 0) { try { s += "|" + math.simplify(node).toString() + "|" + math.derivative(node, "x").toString(); } catch (err) { s += "|E" + (err as Error).message.slice(0, 30); } }
  if (i % 5 == 0) { const n = 3 + i % 4, M = math.matrix(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r == c ? 10 : 0) + rnd(9)))), inv = math.inv(M), lu = math.lup(M), qr = math.qr(M); s += "|" + f(math.det(M)) + "|" + f(math.trace(math.multiply(M, inv))) + "|" + f(math.norm(lu.L, "fro")) + "|" + f(math.abs(qr.R.get([0, 0]))) + "|" + f(math.lusolve(M, Array.from({ length: n }, (_, r) => r + 1)).get([0, 0])) + "|" + f(math.sum(math.transpose(M))) + "|" + f(math.mean(M)) + "|" + f(math.std(M)); }
  if (i % 7 == 0) s += "|" + math.evaluate((1 + rnd(90)) + " km/h to m/s").toString() + "|" + math.evaluate((1 + rnd(50)) + " inch + " + rnd(9) + " cm").format(6) + "|" + f(math.evaluate("(2 + " + rnd(9) + "i) * (1 - 3i) / (1 + i)")) + "|" + big.evaluate("(1 / " + (3 + rnd(40)) + ") + sqrt(" + (2 + rnd(9)) + ")").toString() + "|" + math.format(math.fraction(rnd(99) + 1, 7 + rnd(90)), { fraction: "ratio" }) + "|" + math.evaluate("combinations(" + (10 + rnd(20)) + ", 4) + gcd(" + rnd(999) + ", 36) + " + rnd(20) + "!") + "|" + math.evaluate("[1,2;3,4] * [" + rnd(9) + "; " + rnd(9) + "]").toString();
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
