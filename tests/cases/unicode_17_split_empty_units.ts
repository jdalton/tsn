// Tests split with an empty separator: splits one code unit at a time and a surrogate pair is split in half; compare against [...s] (by code point).
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const s = "a中😀é";
const byUnit = s.split("");
const byPoint = [...s];
console.log(byUnit.length, byPoint.length, s.length);
for (const u of byUnit) console.log(u.length, units(u));
for (const p of byPoint) console.log(p.length, p);
console.log(byUnit.join("") === s, byPoint.join("") === s, byUnit.join("-").length);
console.log("日本語".split("").join("|"), "日本語".split("", 2).join("|"), "😀😀".split("", 3).length);
const rev = "héllo wörld".split("").reverse().join("");
console.log(rev);
const revEmoji = "ab😀".split("").reverse().join("");
console.log(revEmoji.length, units(revEmoji), revEmoji === "😀ba");
let vowels = 0;
for (const ch of "Ünïcödé tëxt".split("")) {
  if ("aeiouäëïöüé".includes(ch.toLowerCase())) vowels++;
}
console.log(vowels);
