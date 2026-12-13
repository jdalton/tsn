// expr-eval + jsep: parse generated arithmetic / logical expressions, evaluate them with variable bindings and custom
// functions, simplify and substitute (expr-eval; not toJSFunction, which needs new Function: ../_fail/expr-eval-tojsfunction), and walk jsep's syntax trees with a small interpreter of our own.
import { Parser } from "expr-eval";
import jsep from "jsep";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const vars = ["x", "y", "z", "rate", "count"];
function ex(d: number): string {
  if (d <= 0) return rnd(3) == 0 ? vars[rnd(vars.length)] : rnd(2) == 0 ? String(rnd(100)) : (rnd(1000) / 10).toString();
  switch (rnd(9)) {
    case 0: return "(" + ex(d - 1) + " + " + ex(d - 1) + ")";
    case 1: return "(" + ex(d - 1) + " * " + ex(d - 1) + ")";
    case 2: return "(" + ex(d - 1) + " - " + ex(d - 1) + ") / (1 + abs(" + ex(d - 1) + "))";
    case 3: return "max(" + ex(d - 1) + ", " + ex(d - 1) + ", 3)";
    case 4: return "(" + ex(d - 1) + " > " + ex(d - 1) + " ? " + ex(d - 1) + " : " + ex(d - 1) + ")";
    case 5: return "sqrt(abs(" + ex(d - 1) + ")) + min(" + ex(d - 1) + ", 7)";
    case 6: return "-" + ex(d - 1) + " % 7";
    case 7: return "clamp(" + ex(d - 1) + ", 0, 100)";
    default: return "(" + ex(d - 1) + ")";
  }
}
const parser = new Parser();
parser.functions.clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fns: { [k: string]: (...a: number[]) => number } = { abs: Math.abs, max: Math.max, min: Math.min, sqrt: Math.sqrt, clamp: (v, lo, hi) => Math.min(hi, Math.max(lo, v)) };
function run(n: any, env: { [k: string]: number }): number {
  switch (n.type) {
    case "Literal": return n.value;
    case "Identifier": return env[n.name];
    case "UnaryExpression": return n.operator == "-" ? -run(n.argument, env) : +run(n.argument, env);
    case "BinaryExpression": { const a = run(n.left, env), b = run(n.right, env); switch (n.operator) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return a / b; case "%": return a % b; case ">": return a > b ? 1 : 0; default: return NaN; } }
    case "ConditionalExpression": return run(n.test, env) ? run(n.consequent, env) : run(n.alternate, env);
    case "CallExpression": return fns[n.callee.name](...n.arguments.map((a: any) => run(a, env)));
    default: return NaN;
  }
}
let h = 66, agree = 0, nodes = 0, total = 0;
function count(n: any): number { let c = 1; for (const k in n) { const v = n[k]; if (v && typeof v === "object") { if (Array.isArray(v)) for (const x of v) c += count(x); else if (typeof v.type === "string") c += count(v); } } return c; }
for (let i = 0; i < 2500; i++) {
  const src = ex(4);
  const e = parser.parse(src), tree = jsep(src); nodes += count(tree);
  const simp = e.simplify({ z: 4 }), sub = e.substitute("x", "2 * y");
  for (let k = 0; k < 6; k++) {
    const env = { x: rnd(100) - 50, y: rnd(100) / 7, z: 4, rate: rnd(100) / 100, count: rnd(10) };
    const a = e.evaluate(env), b = run(tree, env), c = simp.evaluate(env);
    if (Math.abs(a - b) < 1e-9 || (a !== a && b !== b)) agree++; if (a === c || (a !== a && c !== c)) agree++;
    total += a === a && Math.abs(a) < 1e12 ? Math.round(a * 1000) : 0;
  }
  if (i % 16 == 0) h = hash(h, e.toString().length + ":" + e.variables().sort().join() + ":" + sub.variables().length + ":" + e.symbols().length);
}
h = hash(h, String(Parser.evaluate("2 ^ 10 + 5!")) + parser.evaluate("x in [1, 2, 3] and not (y == 2) or false ? 'a' || 'b' : length('xyz')", { x: 2, y: 3 }) + parser.evaluate("f(x) = x * 2; map(f, [1, 2, 3])").join() + parser.evaluate("roundTo(PI, 3) + hypot(3, 4) + (a = 5; a * 2)"));
let errs = 0; for (const bad of ["1 +", "foo(", "2 ** ", "a b"]) { try { parser.parse(bad).evaluate({}); } catch (e: any) { errs++; } try { jsep(bad); } catch (e: any) { errs++; h = hash(h, e.message); } }
console.log("agree", agree, "nodes", nodes, "total", total, "errs", errs, "hash", h);
