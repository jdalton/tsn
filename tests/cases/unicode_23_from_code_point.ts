// Tests String.fromCodePoint: code points above 0xFFFF become a surrogate pair, and surrogate code points are preserved and can merge with adjacent ones.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log(String.fromCodePoint(0x1f600), String.fromCodePoint(0x1f600).length, String.fromCodePoint(65, 0x4e2d, 0x1f389, 0x10ffff).length);
console.log(String.fromCodePoint(0x48, 0x69, 0x21), String.fromCodePoint(0x65e5, 0x672c), String.fromCodePoint(), units(String.fromCodePoint(0, 0x7f, 0x80, 0x7ff, 0x800, 0xffff, 0x10000)));
console.log(units(String.fromCodePoint(0xd83d)), units(String.fromCodePoint(0xd83d, 0xde00)), String.fromCodePoint(0xd83d, 0xde00) === "😀", String.fromCodePoint(0xd83d).length);
const s = "🌍 Earth 地球 𝔘𝔫𝔦";
const cps: number[] = [];
for (const ch of s) cps.push(ch.codePointAt(0) ?? 0);
let back = "";
for (const cp of cps) back += String.fromCodePoint(cp);
console.log(cps.length, s.length, back === s, cps.slice(0, 3).join(","), String.fromCodePoint(...cps) === s);
let row = "";
for (let cp = 0x1f311; cp <= 0x1f318; cp++) row += String.fromCodePoint(cp);
console.log(row, row.length);
function shift(text: string, by: number): string {
  let out = "";
  for (const ch of text) out += String.fromCodePoint((ch.codePointAt(0) ?? 0) + by);
  return out;
}
console.log(shift("😀😁😂", 1), shift("abc中", 1), shift(shift("𝒳𝒴", 5), -5) === "𝒳𝒴");
