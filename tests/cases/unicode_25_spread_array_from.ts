// Tests [...s] and Array.from(s): split into an array by code point; the count differs from split("").
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const s = "I💖日本語";
const a = [...s];
const b = Array.from(s);
const c = s.split("");
console.log(a.length, b.length, c.length, s.length, a.join("|"), b.join("|"));
console.log(a[1], a[1].length, b[1] === "💖", c[1].length, c[1] + c[2] === "💖");
const reversed = [...s].reverse().join("");
console.log(reversed, reversed.length);
const wrong = s.split("").reverse().join("");
console.log(wrong.length, units(wrong), wrong === reversed);
const lone = [..."a\uD83Db\uDE00"];
console.log(lone.length, units(lone[1]), units(lone[3]), lone.join("") === "a\uD83Db\uDE00");
const merged = ["x", ...("😀y"), "z", ...("中")];
console.log(merged.length, merged.join(","));
console.log([...""].length, Array.from("").length, [..."é"].length, [..."é"].length, [..."🇨🇳"].length, [..."👍🏽"].length);
function countChars(text: string): number {
  return [...text].length;
}
const tweets: string[] = ["早安 ☀️", "Bonne journée 🥐", "こんばんは🌙", "plain ascii"];
for (const t of tweets) console.log(t.length, countChars(t));
const up = Array.from("straße").map((ch) => ch.toUpperCase());
console.log(up.join(""), up.length);
