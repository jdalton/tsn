// chevrotain: a lexer and an embedded-actions LL(k) parser for a small JSON-with-comments language and a calculator grammar
// (repetition, alternation, separators, backtracking-free lookahead, error recovery), run over generated inputs.
import { createToken, Lexer, EmbeddedActionsParser } from "chevrotain";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const WS = createToken({ name: "WS", pattern: /\s+/, group: Lexer.SKIPPED }), Comment = createToken({ name: "Comment", pattern: /\/\/[^\n]*/, group: "comments" });
const LCurly = createToken({ name: "LCurly", pattern: /{/ }), RCurly = createToken({ name: "RCurly", pattern: /}/ }), LSquare = createToken({ name: "LSquare", pattern: /\[/ }), RSquare = createToken({ name: "RSquare", pattern: /]/ });
const Comma = createToken({ name: "Comma", pattern: /,/ }), Colon = createToken({ name: "Colon", pattern: /:/ }), True = createToken({ name: "True", pattern: /true/ }), False = createToken({ name: "False", pattern: /false/ }), Null = createToken({ name: "Null", pattern: /null/ });
const Str = createToken({ name: "Str", pattern: /"(?:[^\\"]|\\(?:[bfnrtv"\\/]|u[0-9a-fA-F]{4}))*"/ }), Num = createToken({ name: "Num", pattern: /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/ });
const Plus = createToken({ name: "Plus", pattern: /\+/ }), Minus = createToken({ name: "Minus", pattern: /-/ }), Star = createToken({ name: "Star", pattern: /\*/ }), Slash = createToken({ name: "Slash", pattern: /\// }), LP = createToken({ name: "LP", pattern: /\(/ }), RP = createToken({ name: "RP", pattern: /\)/ }), Ident = createToken({ name: "Ident", pattern: /[a-z]+/ });
const jsonTokens = [WS, Comment, Num, Str, LCurly, RCurly, LSquare, RSquare, Comma, Colon, True, False, Null], calcTokens = [WS, Num, Plus, Minus, Star, Slash, LP, RP, Comma, Ident];
const jsonLexer = new Lexer(jsonTokens, { positionTracking: "onlyStart" }), calcLexer = new Lexer(calcTokens);
class JsonParser extends EmbeddedActionsParser {
  constructor() { super(jsonTokens, { recoveryEnabled: true }); this.performSelfAnalysis(); }
  json = this.RULE("json", () => this.OR([{ ALT: () => this.SUBRULE(this.object) }, { ALT: () => this.SUBRULE(this.array) }]));
  object = this.RULE("object", () => { const o: any = {}; this.CONSUME(LCurly); this.MANY_SEP({ SEP: Comma, DEF: () => { const k = this.CONSUME(Str).image; this.CONSUME(Colon); const v = this.SUBRULE(this.value); this.ACTION(() => { o[JSON.parse(k)] = v; }); } }); this.CONSUME(RCurly); return o; });
  array = this.RULE("array", () => { const a: any[] = []; this.CONSUME(LSquare); this.MANY_SEP({ SEP: Comma, DEF: () => { a.push(this.SUBRULE(this.value)); } }); this.CONSUME(RSquare); return a; });
  value: any = this.RULE("value", () => this.OR([{ ALT: () => { const t = this.CONSUME(Str); return this.ACTION(() => JSON.parse(t.image)); } }, { ALT: () => Number(this.CONSUME(Num).image) }, { ALT: () => this.SUBRULE(this.object) }, { ALT: () => this.SUBRULE(this.array) },
    { ALT: () => { this.CONSUME(True); return true; } }, { ALT: () => { this.CONSUME(False); return false; } }, { ALT: () => { this.CONSUME(Null); return null; } }]));
}
class Calc extends EmbeddedActionsParser {
  constructor() { super(calcTokens); this.performSelfAnalysis(); }
  expr: any = this.RULE("expr", () => { let v = this.SUBRULE(this.term); this.MANY(() => { const op = this.OR([{ ALT: () => this.CONSUME(Plus) }, { ALT: () => this.CONSUME(Minus) }]); const r = this.SUBRULE2(this.term); this.ACTION(() => { v = op.tokenType === Plus ? v + r : v - r; }); }); return v; });
  term = this.RULE("term", () => { let v = this.SUBRULE(this.atom); this.MANY(() => { const op = this.OR([{ ALT: () => this.CONSUME(Star) }, { ALT: () => this.CONSUME(Slash) }]); const r = this.SUBRULE2(this.atom); this.ACTION(() => { v = op.tokenType === Star ? (v * r) % 1000003 : v / (r || 1); }); }); return v; });
  atom = this.RULE("atom", (): number => this.OR([{ ALT: () => Number(this.CONSUME(Num).image) }, { ALT: () => { this.CONSUME(LP); const v = this.SUBRULE(this.expr); this.CONSUME(RP); return v; } },
    { ALT: () => { const f = this.CONSUME(Ident).image; this.CONSUME2(LP); const args: number[] = []; this.AT_LEAST_ONE_SEP({ SEP: Comma, DEF: () => { args.push(this.SUBRULE2(this.expr)); } }); this.CONSUME2(RP); return this.ACTION(() => (f == "max" ? Math.max(...args) : f == "min" ? Math.min(...args) : args.reduce((a, b) => a + b, 0))); } }]));
}
const jp = new JsonParser(), calc = new Calc();
function json(d: number): string { switch (rnd(d > 3 ? 4 : 7)) { case 0: return String(rnd(100000) / 8 - 500); case 1: return "\"" + word() + "\\n\\u00e9 \\\"" + word() + "\\\"\""; case 2: return ["true", "false", "null"][rnd(3)]; case 3: return rnd(1000) + "e-" + rnd(5);
  case 4: { const a: string[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(json(d + 1)); return "[ " + a.join(" , // c" + d + "\n") + " ]"; } default: { const a: string[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push("\"" + word() + i + "\" : " + json(d + 1)); return "{" + a.join(", ") + "}"; } } }
function expr(d: number): string { switch (rnd(d > 4 ? 1 : 6)) { case 0: return String(rnd(1000) / 4); case 1: return "(" + expr(d + 1) + ")"; case 2: return ["max", "min", "sum"][rnd(3)] + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; default: return expr(d + 1) + " " + "+-*/"[rnd(4)] + " " + expr(d + 1); } }
let h = 98, toks = 0, errs = 0, acc = 0, comments = 0;
for (let i = 0; i < 2500; i++) {
  let src = "{\"doc\": " + json(0) + ", \"list\": [" + json(1) + ", " + json(1) + "]}"; if (i % 9 == 0) src = src.replace(/[:\]]/, " ");
  const lx = jsonLexer.tokenize(src); toks += lx.tokens.length; comments += (lx.groups.comments ?? []).length; jp.input = lx.tokens; const v = jp.json(); errs += jp.errors.length + lx.errors.length;
  h = hash(h, JSON.stringify(v ?? null) + (jp.errors.length ? jp.errors[0].name + (jp.errors[0].token.startOffset ?? "") : ""));
  let e = expr(0); if (i % 11 == 0) e += " + )"; const cl = calcLexer.tokenize(e); toks += cl.tokens.length; calc.input = cl.tokens; const r = calc.expr();
  if (calc.errors.length) { errs++; h = hash(h, calc.errors[0].message); } else { acc += Math.round(r) % 1000; h = hash(h, r.toFixed(3)); }
}
console.log("tokens", toks, "comments", comments, "errors", errs, "acc", acc, "hash", h);
