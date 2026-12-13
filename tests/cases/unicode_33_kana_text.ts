// Tests Japanese text processing: convert hiragana to katakana, split sentences by punctuation, count character types, all operating by code unit position.
const text = "吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当がつかぬ。";
console.log(text.length, text.indexOf("。"), text.lastIndexOf("。"), text.split("。").length);
function toKatakana(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    out += c >= 0x3041 && c <= 0x3096 ? String.fromCharCode(c + 0x60) : s.charAt(i);
  }
  return out;
}
console.log(toKatakana(text));
let hira = 0;
let kanji = 0;
let punct = 0;
for (let i = 0; i < text.length; i++) {
  const c = text.charCodeAt(i);
  if (c >= 0x3040 && c <= 0x309f) hira++;
  else if (c >= 0x4e00 && c <= 0x9fff) kanji++;
  else punct++;
}
console.log(hira, kanji, punct);
const sentences = text.split("。");
for (let i = 0; i < sentences.length; i++) {
  const s = sentences[i];
  if (s.length === 0) continue;
  console.log(i, s.length, s.slice(0, 2), s.slice(-2), s.indexOf("は"), s.includes("猫"));
}
const half: string = "ｶﾞｷﾞｸﾞ ﾊﾟﾋﾟ";
const full: string = "ガギグ パピ";
console.log(half.length, full.length, half === full, half.toUpperCase() === half, half.indexOf("ﾞ"), half.split(" ")[1]);
const small = "きゃ・きゅ・きょ・っ・ー";
console.log(small.split("・").join(""), small.split("・").length, small.replaceAll("・", "").length, small.at(-1), small.charAt(1));
const vu1: string = "ゔ";
const vu2: string = "う\u3099";
const ga: string = "が";
const ka: string = "か";
const kaK: string = "カ";
console.log(vu1.length, vu2.length, vu1 === vu2, ga > ka, kaK > ga, "ー".charCodeAt(0).toString(16));
const ruby = "漢字（かんじ）と仮名（かな）";
const open = ruby.indexOf("（");
const close = ruby.indexOf("）");
console.log(ruby.slice(open + 1, close), ruby.slice(0, open), ruby.slice(close + 1), ruby.substring(ruby.lastIndexOf("（") + 1, ruby.lastIndexOf("）")));
