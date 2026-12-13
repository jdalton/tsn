// figlet + table + asciichart + grapheme-splitter + punycode: render generated words in FIGlet fonts (layouts, widths), draw
// bordered text tables and ASCII line charts, split strings into grapheme clusters and convert IDN labels.
import figletNs from "figlet";
import standard from "figlet/importable-fonts/Standard.js";
import slant from "figlet/importable-fonts/Slant.js";
import small from "figlet/importable-fonts/Small.js";
import { table, getBorderCharacters } from "table";
import asciichartNs from "asciichart";
import GraphemeSplitterNs from "grapheme-splitter";
import punycodeNs from "punycode/punycode.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const figlet: any = (figletNs as any).default ?? figletNs, asciichart: any = asciichartNs, GraphemeSplitter: any = (GraphemeSplitterNs as any).default ?? GraphemeSplitterNs, punycode: any = (punycodeNs as any).default ?? punycodeNs;
figlet.parseFont("Standard", standard); figlet.parseFont("Slant", slant); figlet.parseFont("Small", small);
const gs = new GraphemeSplitter(), bits = ["é", "é", "👨‍👩‍👧", "🇯🇵", "日本", "ü", "한", "a", "👍🏽", "\r\n", "ก็", "z"], idn = ["bücher", "münchen", "日本語", "пример", "café", "straße", "ελληνικά", "mañana", "abc"];
let h = 176, bytes = 0, acc = 0;
for (let i = 0; i < 700; i++) {
  const txt = word() + " " + word().toUpperCase() + rnd(100);
  const f = figlet.textSync(txt, { font: ["Standard", "Slant", "Small"][i % 3], horizontalLayout: ["default", "full", "fitted", "controlled smushing", "universal smushing"][i % 5], verticalLayout: i % 2 ? "default" : "fitted", width: 60 + i % 60, whitespaceBreak: true });
  const rows = [["id", "name", "score", "notes"]]; for (let r = 0; r < 6; r++) rows.push([String(i * 10 + r), word() + (r % 3 == 0 ? " 日本" : ""), (rnd(100000) / 100).toFixed(2), (word() + " ").repeat(1 + rnd(9))]);
  const t = table(rows, { border: getBorderCharacters(["honeywell", "norc", "ramac", "void"][i % 4]), columns: { 0: { alignment: "right" }, 2: { alignment: "center", width: 10 }, 3: { width: 18 + i % 9, wrapWord: i % 2 == 0, truncate: 80 } }, drawHorizontalLine: (li: number, n: number) => li < 2 || li == n, singleLine: i % 7 == 0 } as any);
  const s1: number[] = [], s2: number[] = []; let v = 10; for (let k = 0; k < 70; k++) { v += (rnd(100) - 50) / 10; s1.push(v); s2.push(Math.sin(k / 5 + i) * 8 + 5); }
  const ch = asciichart.plot(i % 2 ? [s1, s2] : s1, { height: 8 + i % 6, offset: 3, padding: "       ", format: (x: number) => ("       " + x.toFixed(2)).slice(-7) });
  let g = ""; for (let k = 0; k < 30; k++) g += bits[rnd(bits.length)]; const parts = gs.splitGraphemes(g); acc += parts.length + gs.countGraphemes(g + "x") + [...gs.iterateGraphemes(g.slice(3))].length;
  const dom = idn[rnd(idn.length)] + word() + "." + idn[rnd(idn.length)] + ".com", asc = punycode.toASCII(dom), uni = punycode.toUnicode(asc); acc += punycode.ucs2.decode(g).length + (uni === dom ? 1 : 0);
  bytes += f.length + t.length + ch.length; h = hash(hash(hash(h, f), t), ch + parts.join("|").length + asc + punycode.encode(g.slice(0, 12)) + punycode.decode(punycode.encode(uni)).length);
}
console.log("bytes", bytes, "acc", acc, "hash", h);
