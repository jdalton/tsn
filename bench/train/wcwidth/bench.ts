// wcwidth: terminal column width of generated strings (ASCII, CJK, combining marks, control characters, emoji), by code point, with option variants.
import wcwidth from "wcwidth";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const ranges: number[][] = [[0x20, 0x7e], [0x4e00, 0x9fff], [0x300, 0x36f], [0x1100, 0x115f], [0xff01, 0xff60], [0x0, 0x1f], [0x1f300, 0x1f64f], [0x3040, 0x30ff], [0xac00, 0xd7a3], [0x200b, 0x200f]];
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) { const r = ranges[rnd(rnd(3) == 0 ? 10 : 2)]; s += String.fromCodePoint(r[0] + rnd(r[1] - r[0] + 1)); } return s; }
let h = 1, acc = 0;
for (let i = 0; i < 12000; i++) {
  const s = text(5 + rnd(60)); const w = wcwidth(s); acc += w;
  h = (Math.imul(h, 31) + w + wcwidth(s.slice(0, 7)) + wcwidth.config({ nul: 1, control: 0 })(s) + wcwidth.config({ ambiguousAsWide: true } as any)(s.slice(3))) | 0;
}
console.log("acc", acc, "hash", h, wcwidth("abc中文"), wcwidth("\u0000\u0007"));
