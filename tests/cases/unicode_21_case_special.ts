// Tests special cases in casing: mappings that change length, scripts without case returned unchanged, and lone surrogate code units preserved unchanged.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log("ß".toUpperCase().length, "ﬃ".toUpperCase().length, "ŉ".toUpperCase().length, "İ".toLowerCase().length, "ǰ".toUpperCase().length);
console.log(units("ß".toUpperCase()), units("İ".toLowerCase()), units("ΐ".toUpperCase()), units("ﬓ".toUpperCase()));
console.log("中文没有大小写".toUpperCase(), "ひらがな カタカナ".toUpperCase(), "한국어".toLowerCase(), "😀🎉".toUpperCase(), "١٢٣".toLowerCase());
console.log(units("a\uD83Db".toUpperCase()), units("A\uDE00B".toLowerCase()), units("\uD83D".toUpperCase()), "x\uD83Dy".toUpperCase().length);
console.log("𝒶𝒷𝒸".toUpperCase() === "𝒶𝒷𝒸", "𐓘".toLowerCase(), "𐓀".toUpperCase(), "𞤀".toLowerCase(), "𞤢".toUpperCase(), "𖹀".toLowerCase());
console.log("ꙁ Ꙁ ꚁ Ꚁ".toUpperCase(), "ꙁ Ꙁ ꚁ Ꚁ".toLowerCase(), "ⴀ Ⴀ".toUpperCase(), "ⴀ Ⴀ".toLowerCase(), "ꭰ Ꭰ".toUpperCase(), "ꭰ Ꭰ".toLowerCase());
console.log("ᲀ ᲁ ᲂ ᲃ".toUpperCase(), "ᾐ ᾠ ᾲ ᾴ ᾶ ᾷ".toUpperCase(), "ῂ ῄ ῆ ῇ ῒ ΐ ῖ ῗ".toUpperCase(), "ῢ ΰ ῤ ῦ ῧ ῲ ῴ ῶ ῷ".toUpperCase());
console.log("ẖ ẗ ẘ ẙ ẚ ẛ".toUpperCase(), "ẞ".toLowerCase(), "Ω K Å".toLowerCase(), units("Ω K Å".toLowerCase()), "ⅎ ↄ".toUpperCase());
const title = "ǆungla и ǉubav";
let cap = "";
let start = true;
for (let i = 0; i < title.length; i++) {
  const ch = title.charAt(i);
  cap += start ? ch.toUpperCase() : ch.toLowerCase();
  start = ch === " ";
}
console.log(cap, cap.length, title.length);
let same = 0;
const probes: string[] = ["İ", "ß", "ς", "ǅ", "ﬁ", "é", "Я", "ա", "A", "1", "中"];
for (const p of probes) if (p.toLowerCase().toUpperCase() === p.toUpperCase()) same++;
console.log(same, probes.length);
