// Tests toUpperCase / toLowerCase: Latin letters with diacritics, extended Latin, and special one-to-many mappings.
console.log("crème brûlée".toUpperCase(), "ÀÉÎÕÜ ÇÑ".toLowerCase(), "Ærøskøbing Þórr Ðuð".toUpperCase());
console.log("straße".toUpperCase(), "STRASSE".toLowerCase(), "ẞ".toLowerCase(), "ÿ".toUpperCase(), "Ÿ".toLowerCase());
console.log("ŉ".toUpperCase(), "ǰ".toUpperCase(), "ﬁ ﬂ ﬀ ﬃ ﬄ ﬅ ﬆ".toUpperCase(), "ǅ ǈ ǋ ǲ".toUpperCase(), "ǅ ǈ ǋ ǲ".toLowerCase());
console.log("İstanbul".toLowerCase(), "İstanbul".toLowerCase().length, "ıi".toUpperCase(), "I".toLowerCase(), "ſ".toUpperCase());
console.log("łódź żółć".toUpperCase(), "ŁÓDŹ ŻÓŁĆ".toLowerCase(), "čšžđ".toUpperCase(), "ŐŰ őű".toLowerCase(), "ĳ Ĳ".toUpperCase());
console.log("µ".toUpperCase(), "ª º".toUpperCase(), "ǆ".toUpperCase(), "ȿ ɀ".toUpperCase(), "Ⱥ Ⱦ".toLowerCase());
console.log("ᵃ ⁿ ℡".toUpperCase(), "Ⅷ ⅷ ⓐ Ⓐ".toUpperCase(), "Ⅷ ⅷ ⓐ Ⓐ".toLowerCase(), "ｆｕｌｌ Ｗｉｄｔｈ".toUpperCase());
const words: string[] = ["Zoë", "ÉCOLE", "naïve", "Größe", "ÅNGSTRÖM", "señor", "Ĉapelo"];
const up: string[] = [];
const low: string[] = [];
let grew = 0;
for (const w of words) {
  const u = w.toUpperCase();
  up.push(u);
  low.push(w.toLowerCase());
  if (u.length !== w.length) grew++;
}
console.log(up.join(" "), low.join(" "), grew);
console.log("Mixed 中文 ÀB cd 😀 Ω".toUpperCase(), "Mixed 中文 ÀB cd 😀 Ω".toLowerCase());
console.log("ß".toUpperCase().toLowerCase(), "ǅ".toLowerCase().toUpperCase(), "é".toUpperCase() === "É", "É".toLowerCase() === "é");
