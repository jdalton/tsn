// nearley: Earley parsing with a hand-written compiled grammar (arithmetic with precedence, function calls, an ambiguous
// rule), fed generated expressions in chunks; results, ambiguity counts and error positions are collected.
import nearley from "nearley";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const lit = (s: string) => ({ literal: s }), id = (d: any[]) => d[0];
const grammar: any = { Lexer: undefined, ParserStart: "main", ParserRules: [
  { name: "main", symbols: ["_", "sum", "_"], postprocess: (d: any[]) => d[1] },
  { name: "sum", symbols: ["sum", "_", lit("+"), "_", "prod"], postprocess: (d: any[]) => d[0] + d[4] }, { name: "sum", symbols: ["sum", "_", lit("-"), "_", "prod"], postprocess: (d: any[]) => d[0] - d[4] }, { name: "sum", symbols: ["prod"], postprocess: id },
  { name: "prod", symbols: ["prod", "_", lit("*"), "_", "unary"], postprocess: (d: any[]) => (d[0] * d[4]) % 1000003 }, { name: "prod", symbols: ["prod", "_", lit("/"), "_", "unary"], postprocess: (d: any[]) => d[0] / (d[4] || 1) }, { name: "prod", symbols: ["unary"], postprocess: id },
  { name: "unary", symbols: [lit("-"), "unary"], postprocess: (d: any[]) => -d[1] }, { name: "unary", symbols: ["atom"], postprocess: id },
  { name: "atom", symbols: ["number"], postprocess: id }, { name: "atom", symbols: [lit("("), "_", "sum", "_", lit(")")], postprocess: (d: any[]) => d[2] },
  { name: "atom", symbols: ["name", lit("("), "_", "args", "_", lit(")")], postprocess: (d: any[]) => (d[0] == "max" ? Math.max(...d[3]) : d[0] == "min" ? Math.min(...d[3]) : d[3].reduce((a: number, b: number) => a + b, 0)) },
  { name: "args", symbols: ["sum"], postprocess: (d: any[]) => [d[0]] }, { name: "args", symbols: ["args", "_", lit(","), "_", "sum"], postprocess: (d: any[]) => d[0].concat([d[4]]) },
  { name: "number$e1", symbols: [/[0-9]/] }, { name: "number$e1", symbols: ["number$e1", /[0-9]/], postprocess: (d: any[]) => d[0].concat([d[1]]) },
  { name: "number", symbols: ["number$e1"], postprocess: (d: any[]) => Number(d[0].join("")) }, { name: "number", symbols: ["number$e1", lit("."), "number$e1"], postprocess: (d: any[]) => Number(d[0].join("") + "." + d[2].join("")) },
  { name: "name$e1", symbols: [/[a-z]/] }, { name: "name$e1", symbols: ["name$e1", /[a-z]/], postprocess: (d: any[]) => d[0].concat([d[1]]) }, { name: "name", symbols: ["name$e1"], postprocess: (d: any[]) => d[0].join("") },
  { name: "_", symbols: [] }, { name: "_", symbols: ["_", /[ \t\n]/], postprocess: () => null },
] };
const compiled = nearley.Grammar.fromCompiled(grammar);
function expr(d: number): string { switch (rnd(d > 3 ? 1 : 6)) { case 0: return String(rnd(1000) / 4); case 1: return "(" + expr(d + 1) + ")"; case 2: return ["max", "min", "sum"][rnd(3)] + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 3: return "-" + expr(d + 1); default: return expr(d + 1) + [" + ", " - ", "*", " / "][rnd(4)] + expr(d + 1); } }
let h = 109, ok = 0, bad = 0, amb = 0, acc = 0;
for (let i = 0; i < 8000; i++) {
  let e = expr(0); if (i % 9 == 0) e = e.slice(0, e.length >> 1) + " ? " + e.slice(e.length >> 1);
  const p = new nearley.Parser(compiled);
  try { const half = e.length >> 1; p.feed(e.slice(0, half)); p.feed(e.slice(half)); const r = p.results; if (r.length == 0) { bad++; h = hash(h, "incomplete"); } else { ok++; if (r.length > 1) amb++; acc += Math.round(r[0]) % 1000; h = hash(h, Number(r[0]).toFixed(3)); } }
  catch (x: any) { bad++; h = hash(h, String(x.offset) + String(x.message).split("\n")[0]); }
}
console.log("ok", ok, "bad", bad, "ambiguous", amb, "acc", acc, "hash", h);
