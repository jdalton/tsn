// cli-table3 + wrap-ansi + kleur + picocolors: render generated tables (spans, alignment, word wrap, custom borders, coloured
// cells) and wrap coloured paragraphs to several widths (hard wrap, trim, word wrap) with ANSI sequences kept intact.
import Table from "cli-table3";
import wrapAnsi from "wrap-ansi";
import kleur from "kleur";
import pc from "picocolors";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
kleur.enabled = true; const p = pc.createColors(true);
const paints = [(s: string) => kleur.red().bold(s), (s: string) => kleur.bgBlue().white(s), (s: string) => p.green(p.underline(s)), (s: string) => p.bgYellow(p.black(s)), (s: string) => kleur.dim().italic().cyan(s), (s: string) => s, (s: string) => p.magenta(s + p.bold(" !") + " ok")];
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += (rnd(5) == 0 ? paints[rnd(paints.length)](word()) : rnd(9) == 0 ? "超长的词 " + word() : rnd(11) == 0 ? "averyveryverylongwordwithoutbreaks" + rnd(99) : word()) + (rnd(12) == 0 ? "\n" : " "); return s; }
let h = 124, bytes = 0;
for (let i = 0; i < 60; i++) {
  const t = new Table({ head: ["id", p.bold("name"), "note", "amount"], ...(i % 3 == 0 ? { colWidths: [6, 14, 30, 12] } : {}), colAligns: ["right", "left", "left", "right"], wordWrap: i % 2 == 0, wrapOnWordBoundary: i % 4 != 0, style: { head: i % 5 == 0 ? [] : ["cyan"], border: i % 5 == 0 ? [] : ["grey"], compact: i % 7 == 0, "padding-left": 1 + (i % 2) },
    ...(i % 6 == 0 ? { chars: { top: "═", "top-mid": "╤", "top-left": "╔", "top-right": "╗", bottom: "═", "bottom-mid": "╧", "bottom-left": "╚", "bottom-right": "╝", left: "║", "left-mid": "╟", mid: "─", "mid-mid": "┼", right: "║", "right-mid": "╢", middle: "│" } } : {}) } as any);
  const n = 3 + rnd(8); for (let r = 0; r < n; r++) t.push([i * 10 + r, paints[r % paints.length](word()), text(2 + rnd(8)), (rnd(1000000) / 100).toFixed(2)] as any);
  t.push([{ colSpan: 2, content: kleur.yellow("total"), hAlign: "center" }, { rowSpan: 2, content: "spans\ntwo rows", vAlign: "center" }, "1"] as any, ["a", "b", "2"] as any);
  const out = t.toString(); bytes += out.length; h = hash(h, out);
  const v = new Table(); v.push({ key: word() } as any, { [p.red("other")]: text(3) } as any); h = hash(h, v.toString() + t.width);
  const para = text(30 + rnd(60));
  for (const [w, o] of [[20, {}], [40, { hard: true }], [12, { hard: true, trim: false }], [60, { wordWrap: false }], [8, { hard: true }]] as any[]) { const wr = wrapAnsi(para, w, o); bytes += wr.length; h = hash(h, wr); }
}
console.log("bytes", bytes, "hash", h, p.isColorSupported, kleur.red("x").length, pc.createColors(false).red("x"));
