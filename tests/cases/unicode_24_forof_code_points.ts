// Tests for-of iteration over strings: walks by code point, an emoji is a single unit, and a lone surrogate code unit counts as one.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const s = "a中😀é👍🏽";
let n = 0;
let out = "";
for (const ch of s) {
  n++;
  out += "<" + ch + ":" + ch.length + ">";
}
console.log(n, s.length, out);
let count = 0;
const lone = "x\uD83Dy\uDE00z😀\uDE00";
for (const ch of lone) {
  count++;
  console.log(ch.length, units(ch));
}
console.log(count, lone.length);
const family = "👨‍👩‍👧‍👦";
let pieces = 0;
let joiners = 0;
for (const ch of family) {
  pieces++;
  if (ch === "‍") joiners++;
}
console.log(pieces, joiners, family.length);
let widths = "";
for (const ch of "aé中😀") widths += ch.length;
console.log(widths);
let acc = "";
for (const ch of "héllo wörld") {
  if (ch === " ") continue;
  if (ch === "r") break;
  acc += ch.toUpperCase();
}
console.log(acc);
const text = "数据：α=1，β=2，γ=3；表情 🎯🎯";
let han = 0;
let greek = 0;
let big = 0;
for (const ch of text) {
  const cp = ch.codePointAt(0) ?? 0;
  if (cp >= 0x4e00 && cp <= 0x9fff) han++;
  else if (cp >= 0x370 && cp <= 0x3ff) greek++;
  else if (cp > 0xffff) big++;
}
console.log(han, greek, big);
for (const ch of "") console.log("不会执行", ch);
