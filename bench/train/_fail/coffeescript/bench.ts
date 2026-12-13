// FAILS on v2: build: `require` used as a value (coffeescript/lib/coffeescript/index.js:52). (Node's bundle also fails in the tool: register.js resolves ../../bin/coffee, which bun cannot bundle.)
// coffeescript: compile generated CoffeeScript modules (classes, comprehensions, destructuring, string interpolation,
// existential operators, splats, switch / when) to JavaScript, bare and wrapped, plus tokens and nodes.
import * as CSNs from "coffeescript";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const CoffeeScript: any = (CSNs as any).default ?? CSNs;
function ex(d: number): string { switch (rnd(d > 2 ? 4 : 9)) { case 0: return String(rnd(1000)); case 1: return word(); case 2: return "\"" + word() + " #{" + word() + "}\""; case 3: return "@" + word(); case 4: return "(" + ex(d + 1) + " + " + ex(d + 1) + ")"; case 5: return word() + "(" + ex(d + 1) + ", " + ex(d + 1) + ")"; case 6: return "(if " + ex(d + 1) + " > " + rnd(9) + " then " + ex(d + 1) + " else " + ex(d + 1) + ")"; case 7: return word() + "?." + word() + " ? " + ex(d + 1); default: return "(x * " + (1 + rnd(9)) + " for x in " + word() + " when x % 2 is 0)"; } }
function body(ind: string, d: number): string { let s = ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) { switch (rnd(d > 1 ? 4 : 7)) { case 0: s += ind + word() + " = " + ex(0) + "\n"; break; case 1: s += ind + "console.log " + ex(1) + "\n"; break; case 2: s += ind + "{" + word() + ", " + word() + "} = " + word() + "\n"; break; case 3: s += ind + "return " + ex(1) + " unless " + word() + "?\n"; break;
      case 4: s += ind + "for item, i in " + word() + "\n" + body(ind + "  ", d + 1); break; case 5: s += ind + "if " + ex(1) + " isnt " + ex(1) + "\n" + body(ind + "  ", d + 1) + ind + "else\n" + body(ind + "  ", d + 1); break; default: s += ind + "switch " + word() + "\n" + ind + "  when 1, 2 then " + ex(1) + "\n" + ind + "  when \"" + word() + "\"\n" + body(ind + "    ", d + 1) + ind + "  else " + ex(1) + "\n"; } } return s; }
function mod(i: number): string { let s = "# module " + i + "\n{helper} = require './helper'\n"; const n = 2 + rnd(4); for (let k = 0; k < n; k++) s += "fn" + k + " = (items, options = {}, rest...) ->\n" + body("  ", 0) + "  items.length\n\n"; s += "class Store" + i + " extends Base\n  @registry: {}\n  constructor: (@name, @value = " + rnd(9) + ") ->\n    super()\n    @count = 0\n  increment: (by_ = 1) =>\n    @count += by_\n    this\n  describe: -> \"#{@name}: #{@count}\"\n\nmodule.exports = {Store" + i + ", fn0}\n"; return s; }
let h = 150, inB = 0, outB = 0, toks = 0, errs = 0;
for (let i = 0; i < 40; i++) {
  const src = mod(i); inB += src.length;
  const a = CoffeeScript.compile(src), b = CoffeeScript.compile(src, { bare: true, header: false }); outB += a.length + b.length; h = hash(hash(h, a), b);
  if (i % 4 == 0) { toks += CoffeeScript.tokens(src).length; h = hash(h, ((nn: any) => (nn.body ?? nn).expressions.length)(CoffeeScript.nodes(src)) + ":" + CoffeeScript.compile(src, { sourceMap: true, filename: "m" + i + ".coffee" }).v3SourceMap.length); }
  if (i % 10 == 0) { try { CoffeeScript.compile("x = (\n  y ->\n" + " ".repeat(i % 3) + "z = ]"); } catch (e: any) { errs++; h = hash(h, e.name + ":" + (e.location ? e.location.first_line : "")); } }
}
console.log("in", inB, "out", outB, "tokens", toks, "errors", errs, "hash", h, CoffeeScript.VERSION.length > 0);
