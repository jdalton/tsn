// Tests emoji sequences: skin tone modifiers, families joined by zero-width joiners, flags, and symbols with variation selectors; length and slicing are in code units.
const thumbs = "👍🏽";
const family = "👨‍👩‍👧‍👦";
const flag = "🇨🇳";
const heart = "❤️";
const keycap = "1️⃣";
const pirate = "🏴‍☠️";
console.log(thumbs.length, family.length, flag.length, heart.length, keycap.length, pirate.length);
console.log([...thumbs].length, [...family].length, [...flag].length, [...heart].length, [...keycap].length, [...pirate].length);
console.log(thumbs.slice(0, 2), thumbs.slice(2), family.slice(0, 2), family.slice(3, 5), family.slice(-2), flag.slice(0, 2), flag.slice(2));
console.log(family.split("‍").join("+"), family.split("‍").length, family.indexOf("‍"), family.lastIndexOf("‍"));
console.log(family.indexOf("👧"), family.includes("👩"), family.startsWith("👨"), family.endsWith("👦"), family.charCodeAt(2), family.codePointAt(3));
const tones: string[] = ["🏻", "🏼", "🏽", "🏾", "🏿"];
let wave = "";
for (const t of tones) wave += "👋" + t;
console.log(wave, wave.length, [...wave].length, wave.indexOf("🏾"), wave.slice(4, 8));
const base = thumbs.slice(0, 2);
const tone = thumbs.slice(2);
console.log(base, tone, (base + tones[4]), (base + tones[4]).length, tone === tones[2], base + tone === thumbs);
const text = "团队：👩‍💻 + 👨🏿‍🚀 = 🚀🌕！";
let joiners = 0;
let astral = 0;
for (const ch of text) {
  if (ch === "‍") joiners++;
  if (ch.length === 2) astral++;
}
console.log(text.length, joiners, astral, text.indexOf("🚀"), text.lastIndexOf("🚀"), text.replace("👨🏿‍🚀", "宇航员"), text.toUpperCase() === text);
console.log(heart.charCodeAt(0).toString(16), heart.charCodeAt(1).toString(16), heart.slice(0, 1), heart.slice(0, 1).length, keycap.slice(0, 1), keycap.at(-1) === "⃣");
console.log(flag.repeat(3).length, (flag + "🇯🇵").slice(2, 6), family.padEnd(13, "·").length, family.padStart(12, "👍").length);
