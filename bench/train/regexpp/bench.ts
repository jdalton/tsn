// @eslint-community/regexpp: parse generated regular-expression literals to an AST, validate them (including invalid
// ones, with the error positions) and walk the trees with a visitor.
import { RegExpParser, RegExpValidator, visitRegExpAST, parseRegExpLiteral } from "@eslint-community/regexpp";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function atom(d: number): string { const k = rnd(d > 2 ? 9 : (rnd(40) == 0 ? 16 : 14)); switch (k) { case 0: return word(); case 1: return "\\d"; case 2: return "\\w+"; case 3: return "[a-z" + (rnd(2) ? "0-9" : "\\s") + (rnd(3) == 0 ? "\\-_" : "") + "]"; case 4: return "[^" + word()[0] + "\\]\\u00e9]"; case 5: return "."; case 6: return "\\b"; case 7: return "\\u{1F600}"; case 8: return "\\p{Lu}"; case 9: return "(" + alt(d + 1) + ")"; case 10: return "(?:" + alt(d + 1) + ")"; case 11: return "(?<" + word() + rnd(99) + ">" + alt(d + 1) + ")"; case 12: return "(?=" + alt(d + 1) + ")"; case 13: return "(?<!" + word() + ")"; case 14: return "\\1"; default: return "\\k<nope>"; } }
function seq(d: number): string { let s = ""; for (let i = 1 + rnd(4); i > 0; i--) { const a = atom(d); s += a + (a == "\\b" || a == "\\w+" || a.startsWith("(?=") || a.startsWith("(?<!") ? "" : ["", "", "*", "+?", "?", "{2,5}", "{3}", "{1,}?"][rnd(8)]); } return s; }
function alt(d: number): string { return rnd(3) == 0 ? seq(d) + "|" + seq(d) : seq(d); }
const parser = new RegExpParser({ ecmaVersion: 2024 }), flagsList = ["u", "gu", "imsuy", "v", "dgu", "u", "gimuy"];
let h = 269, nodes = 0, bad = 0;
for (let i = 0; i < 12000; i++) {
  const src = (rnd(4) == 0 ? "^" : "") + alt(0) + (rnd(4) == 0 ? "$" : "") + (i % 97 == 0 ? "(" : ""), flags = flagsList[i % flagsList.length]; let s = "";
  try { const ast = parser.parseLiteral("/" + src + "/" + flags), counts: Record<string, number> = {}; let n = 0; const bump = (k: string) => { counts[k] = (counts[k] || 0) + 1; n++; };
    visitRegExpAST(ast, { onAlternativeEnter() { bump("alt"); }, onCapturingGroupEnter(g) { bump("cap" + (g.name ? "N" : "")); }, onCharacterClassEnter(c) { bump(c.negate ? "ncls" : "cls"); }, onCharacterEnter() { bump("ch"); }, onQuantifierEnter(q) { bump("q" + (q.greedy ? "" : "L") + (q.max == Infinity ? "inf" : q.max)); }, onAssertionEnter(a) { bump("as" + a.kind); }, onBackreferenceEnter() { bump("ref"); }, onCharacterSetEnter(c) { bump("set" + c.kind); }, onGroupEnter() { bump("grp"); }, onCharacterClassRangeEnter(r) { bump("rng" + (r.max.value - r.min.value)); } });
    nodes += n; s = n + ":" + Object.keys(counts).sort().map(k => k + counts[k]).join(",") + ":" + ast.pattern.alternatives.length + ":" + ast.flags.unicode + ast.flags.global + ast.flags.unicodeSets + ":" + ast.raw.length; }
  catch (e: any) { bad++; s = "E" + e.index + ":" + e.message.slice(e.message.indexOf(": ") + 2); }
  if (i % 10 == 0) { const v = new RegExpValidator({ ecmaVersion: 2018, onCharacter() { nodes++; } }); try { v.validatePattern(src, 0, src.length, { unicode: false }); s += "|ok"; } catch (e: any) { s += "|" + e.index; } try { s += "|" + parseRegExpLiteral(new RegExp(word() + "(\\d+)", "gi")).pattern.raw; } catch (e: any) { s += "|x"; } }
  h = hash(h, s);
}
console.log("nodes", nodes, "invalid", bad, "hash", h);
