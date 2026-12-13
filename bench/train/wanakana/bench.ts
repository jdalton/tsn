// wanakana: kana / romaji conversion over generated Japanese and Latin text: toKana, toRomaji, toHiragana, toKatakana, isJapanese, stripOkurigana, tokenize.
import * as wk from "wanakana";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const syl = ["ka", "ki", "ku", "ke", "ko", "sha", "shi", "chi", "tsu", "nn", "n", "ryo", "kyo", "ta", "to", "na", "ni", "ha", "hi", "fu", "ma", "mi", "ya", "yu", "yo", "ra", "ri", "ru", "wa", "wo", "a", "i", "u", "e", "o", "ppa", "kka", "tte", "-"];
function rom(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += syl[rnd(syl.length)]; return s; }
let h = 1, acc = 0;
for (let i = 0; i < 6000; i++) {
  const r = rom(2 + rnd(12)), hira = wk.toHiragana(r), kata = wk.toKatakana(r), back = wk.toRomaji(hira);
  acc += hira.length + back.length; h = hash(h, hira + kata + back + wk.toKana(r.toUpperCase()) + wk.toKana(r, { IMEMode: true }));
  const mixed = hira + "漢字" + r + kata + "123";
  h = hash(h, wk.tokenize(mixed).map((t: any) => t.type).join(",") + wk.isJapanese(mixed) + wk.isKana(hira) + wk.isRomaji(r) + wk.isMixed(mixed) + wk.stripOkurigana("食べる" + hira));
  h = hash(h, wk.toKatakana(hira, { passRomaji: true }) + wk.toHiragana(kata));
}
console.log("acc", acc, "hash", h);
