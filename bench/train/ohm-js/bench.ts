// ohm-js: define an arithmetic / assignment grammar, match generated programs, and evaluate and pretty-print them with
// semantic operations and attributes; failed matches report their position.
import * as ohmNs from "ohm-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ohm: any = (ohmNs as any).default ?? ohmNs;
const g = ohm.grammar(`Calc {
  Program = Stmt*
  Stmt = ident "=" Exp ";" -- assign
       | "print" Exp ";" -- print
  Exp = Exp "+" Term -- add
      | Exp "-" Term -- sub
      | Term
  Term = Term "*" Factor -- mul
       | Term "/" Factor -- div
       | Term "%" Factor -- mod
       | Factor
  Factor = "-" Factor -- neg
         | Primary "^" Factor -- pow
         | Primary
  Primary = "(" Exp ")" -- paren
          | ident "(" ListOf<Exp, ","> ")" -- call
          | number
          | ident
  ident = letter (alnum | "_")*
  number = digit+ ("." digit+)?
  comment = "#" (~"\\n" any)*
  space += comment
}`);
const env: Record<string, number> = {}; let printed = 0;
const fns: Record<string, (...a: number[]) => number> = { max: Math.max, min: Math.min, abs: Math.abs, sum: (...a) => a.reduce((x, y) => x + y, 0), sq: x => x * x };
const sem = g.createSemantics();
sem.addOperation("eval", { Program(ss: any) { let last = 0; for (const s of ss.children) last = s.eval(); return last; }, Stmt_assign(id: any, _e: any, e: any, _s: any) { return (env[id.sourceString] = e.eval()); }, Stmt_print(_p: any, e: any, _s: any) { printed++; return e.eval(); }, Exp_add(a: any, _o: any, b: any) { return a.eval() + b.eval(); }, Exp_sub(a: any, _o: any, b: any) { return a.eval() - b.eval(); }, Term_mul(a: any, _o: any, b: any) { return a.eval() * b.eval() % 1000003; }, Term_div(a: any, _o: any, b: any) { const d = b.eval(); return d == 0 ? 0 : Math.trunc(a.eval() / d); }, Term_mod(a: any, _o: any, b: any) { const d = b.eval(); return d == 0 ? 0 : a.eval() % d; }, Factor_neg(_o: any, a: any) { return -a.eval(); }, Factor_pow(a: any, _o: any, b: any) { return Math.pow(a.eval() % 10, Math.abs(b.eval()) % 5); }, Primary_paren(_l: any, e: any, _r: any) { return e.eval(); }, Primary_call(id: any, _l: any, args: any, _r: any) { const f = fns[id.sourceString]; const xs = args.asIteration().children.map((c: any) => c.eval()); return f ? f(...xs) : xs.length; }, number(_i: any, _d: any, _f: any) { return parseFloat(this.sourceString); }, ident(_a: any, _b: any) { return env[this.sourceString] ?? 1; } });
sem.addOperation("show", { Program(ss: any) { return ss.children.map((s: any) => s.show()).join("\n"); }, Stmt_assign(id: any, _e: any, e: any, _s: any) { return id.sourceString + " := " + e.show(); }, Stmt_print(_p: any, e: any, _s: any) { return "? " + e.show(); }, _nonterminal(...ch: any[]) { return ch.length == 3 && ch[1].isTerminal() ? "(" + ch[0].show() + " " + ch[1].sourceString + " " + ch[2].show() + ")" : ch.map(c => c.show()).join(""); }, _terminal() { return this.sourceString; }, _iter(...ch: any[]) { return ch.map(c => c.show()).join(","); }, Primary_call(id: any, _l: any, args: any, _r: any) { return id.sourceString + "[" + args.asIteration().children.map((c: any) => c.show()).join("; ") + "]"; }, number(_i: any, _d: any, _f: any) { return this.sourceString; }, ident(_a: any, _b: any) { return this.sourceString; } });
sem.addAttribute("depth", { _nonterminal(...ch: any[]) { let m = 0; for (const c of ch) m = Math.max(m, c.depth); return m + 1; }, _terminal() { return 0; }, _iter(...ch: any[]) { let m = 0; for (const c of ch) m = Math.max(m, c.depth); return m; } });
const vars = ["a", "b", "c", "x1", "y_2", "total"];
function ex(d: number): string { if (d > 3 || rnd(4) == 0) return rnd(2) ? String(rnd(100)) + (rnd(5) == 0 ? "." + rnd(100) : "") : vars[rnd(vars.length)]; switch (rnd(8)) { case 0: return "(" + ex(d + 1) + ")"; case 1: return ["max", "min", "abs", "sum", "sq", "other"][rnd(6)] + "(" + ex(d + 1) + (rnd(2) ? ", " + ex(d + 1) : "") + ")"; case 2: return "-" + ex(d + 1); case 3: return rnd(9) + " ^ " + rnd(4); default: return ex(d + 1) + " " + "+-*/%"[rnd(5)] + " " + ex(d + 1); } }
let h = 178, ok = 0, bad = 0, acc = 0;
for (let i = 0; i < 420; i++) {
  let src = ""; const n = 3 + rnd(6); for (let k = 0; k < n; k++) src += (rnd(3) ? vars[rnd(vars.length)] + " = " + ex(0) : "print " + ex(0)) + ";" + (rnd(4) == 0 ? " # " + word() : "") + "\n"; if (i % 15 == 0) src += "x = (1 + ;";
  const m = g.match(src);
  if (m.succeeded()) { ok++; const s = sem(m), v = s.eval(), text = s.show(); acc += s.depth; h = hash(h, v + ":" + text); if (i % 10 == 0) { const e = g.match(ex(0), "Exp"); if (e.succeeded()) h = hash(h, String(sem(e).eval())); } }
  else { bad++; h = hash(h, m.shortMessage + ":" + m.getRightmostFailurePosition()); }
}
console.log("ok", ok, "bad", bad, "printed", printed, "acc", acc, "hash", h);
