// Tests length: Chinese, Japanese kana, Latin letters with diacritics, combining characters, and emoji all count in UTF-16 code units.
const samples: string[] = [
  "",
  "hello",
  "你好",
  "你好，世界！",
  "こんにちは",
  "カタカナ",
  "café",
  "café",
  "naïve",
  "😀",
  "😀😀",
  "a😀b",
  "👍🏽",
  "👨‍👩‍👧‍👦",
  "🇨🇳",
  "𝒳𝒴𝒵",
  "Ω≈ç√∫",
  "中a文b😀c",
];
let total = 0;
for (let i = 0; i < samples.length; i++) {
  const s = samples[i];
  total += s.length;
  console.log(i, s, s.length);
}
console.log("total", total);
const long = "订单 A100 已发货 🚚，预计 3 天送达。";
console.log(long.length, long.length === 22, (long + long).length);
let grown = "";
for (let i = 0; i < 10; i++) {
  grown += "数" + i + "😀";
  console.log(grown.length);
}
