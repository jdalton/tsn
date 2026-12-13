// pinyin-pro: Chinese text to pinyin (tone marks, numbers, first letters, polyphonic words) and back (match / html) over generated text.
import { pinyin, convert, match, html, polyphonic, customPinyin } from "pinyin-pro";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const chars = "你好世界中国人民共和爱我们学习工作天气今明重庆银行工资觉得说话快乐高兴大小多少水火山林走路读书";
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += rnd(8) == 0 ? " abc"[rnd(4)] : chars[rnd(chars.length)]; return s; }
let h = 1, acc = 0;
for (let i = 0; i < 1500; i++) {
  const t = text(4 + rnd(20));
  const outs = [pinyin(t), pinyin(t, { toneType: "num" }), pinyin(t, { toneType: "none", type: "array" }), pinyin(t, { pattern: "first", toneType: "none" }), pinyin(t, { v: true, nonZh: "consecutive" }), convert("ni3 hao3"), String(match(t, "ni")), polyphonic(t.slice(0, 4)).join("|")];
  for (const o of outs) { const s = Array.isArray(o) ? o.join(",") : String(o); acc += s.length; h = hash(h, s); }
  if (i % 50 == 0) h = hash(h, html(t.slice(0, 8)));
}
console.log("acc", acc, "hash", h);
