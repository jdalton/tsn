// parsimmon: parser combinators: a JSON parser and an arithmetic-expression parser built from regexp / string / seq / alt /
// sepBy / lazy / chainl-style folds, run over generated inputs, with error positions for broken ones.
import P from "parsimmon";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ws = P.regexp(/\s*/m), tok = (p: any) => p.skip(ws), sym = (s: string) => tok(P.string(s));
const esc: any = { b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
const J: any = P.createLanguage({
  value: (r: any) => P.alt(r.object, r.array, r.string, r.number, r.null, r.true, r.false).thru((p: any) => ws.then(p)),
  null: () => sym("null").result(null), true: () => sym("true").result(true), false: () => sym("false").result(false),
  string: () => tok(P.regexp(/"((?:\\.|.)*?)"/, 1)).map((s: string) => s.replace(/\\(u[0-9a-fA-F]{4}|[^u])/g, (_: string, e: string) => (e[0] == "u" ? String.fromCharCode(parseInt(e.slice(1), 16)) : esc[e] ?? e))).desc("string"),
  number: () => tok(P.regexp(/-?(0|[1-9][0-9]*)([.][0-9]+)?([eE][+-]?[0-9]+)?/)).map(Number).desc("number"),
  array: (r: any) => sym("[").then(r.value.sepBy(sym(","))).skip(sym("]")),
  pair: (r: any) => P.seq(r.string.skip(sym(":")), r.value),
  object: (r: any) => sym("{").then(r.pair.sepBy(sym(","))).skip(sym("}")).map((ps: any[]) => { const o: any = {}; for (const [k, v] of ps) o[k] = v; return o; }),
});
const num = tok(P.regexp(/[0-9]+(\.[0-9]+)?/)).map(Number), ident = tok(P.regexp(/[a-z]+/));
const E: any = P.lazy(() => P.seqMap(T, P.seq(P.alt(sym("+"), sym("-")), T).many(), (a: number, rest: any[]) => rest.reduce((x, [op, y]) => (op == "+" ? x + y : x - y), a)));
const T: any = P.lazy(() => P.seqMap(U, P.seq(P.alt(sym("*"), sym("/"), sym("%")), U).many(), (a: number, rest: any[]) => rest.reduce((x, [op, y]) => (op == "*" ? x * y : op == "/" ? x / (y || 1) : x % (y || 1)), a)));
const U: any = P.lazy(() => P.alt(sym("-").then(U).map((x: number) => -x), F));
const F: any = P.lazy(() => P.alt(num, P.seqMap(ident, sym("(").then(E.sepBy(sym(","))).skip(sym(")")), (f: string, a: number[]) => (f == "max" ? Math.max(0, ...a) : f == "min" ? Math.min(0, ...a) : a.reduce((x, y) => x + y, f.length))), ident.map((s: string) => s.length), sym("(").then(E).skip(sym(")"))));
function json(d: number): string { switch (rnd(d > 3 ? 4 : 7)) { case 0: return String(rnd(100000) / 8 - 500); case 1: return "\"" + word() + "\\n\\u00e9 \\\"" + word() + "\\\"\""; case 2: return ["true", "false", "null"][rnd(3)]; case 3: return rnd(1000) + "e-" + rnd(5);
  case 4: { const a: string[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(json(d + 1)); return "[ " + a.join(" ,\n") + " ]"; } default: { const a: string[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push("\"" + word() + i + "\" : " + json(d + 1)); return "{" + a.join(", ") + "}"; } } }
function expr(d: number): string { switch (rnd(d > 4 ? 2 : 7)) { case 0: return String(rnd(1000) / 4); case 1: return word(); case 2: return "(" + expr(d + 1) + ")"; case 3: return "-" + expr(d + 1); case 4: return ["max", "min", "sum"][rnd(3)] + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; default: return expr(d + 1) + " " + "+-*/%"[rnd(5)] + " " + expr(d + 1); } }
let h = 97, ok = 0, bad = 0, acc = 0;
for (let i = 0; i < 6000; i++) {
  let src = "{\"doc\": " + json(0) + ", \"list\": [" + json(1) + ", " + json(1) + "]}"; if (i % 9 == 0) src = src.slice(0, src.length - 1 - rnd(10)) + (rnd(2) ? "" : "?");
  const r = J.value.parse(src); if (r.status) { ok++; h = hash(h, JSON.stringify(r.value)); } else { bad++; h = hash(h, r.index.line + ":" + r.index.column + r.expected.slice(0, 3).join(",")); }
  let e = expr(0); if (i % 11 == 0) e += " +"; const v = ws.then(E).parse(e); if (v.status) { ok++; acc += Math.round(v.value) % 1000; h = hash(h, v.value.toFixed(3)); } else { bad++; h = hash(h, P.formatError(e, v).length + ":" + v.index.offset); }
}
console.log("ok", ok, "bad", bad, "acc", acc, "hash", h, P.digits.sepBy1(P.string(".")).tryParse("1.22.333").join("|"));
