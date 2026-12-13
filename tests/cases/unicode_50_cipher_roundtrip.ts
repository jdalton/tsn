// Tests per-code-unit transform and round-trip: add a number to each code unit and subtract it back, reverse, encode by code point to hex and decode back; results should match the original code unit by code unit.
function shift(s: string, key: number): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += String.fromCharCode((s.charCodeAt(i) + key + 65536) % 65536);
  return out;
}
function reverseUnits(s: string): string {
  let out = "";
  for (let i = s.length - 1; i >= 0; i--) out += s[i];
  return out;
}
function reversePoints(s: string): string {
  let out = "";
  for (const ch of s) out = ch + out;
  return out;
}
function encode(s: string): string {
  const parts: string[] = [];
  for (const ch of s) parts.push((ch.codePointAt(0) ?? 0).toString(16));
  return parts.join("-");
}
function decode(e: string): string {
  if (e.length === 0) return "";
  let out = "";
  for (const p of e.split("-")) out += String.fromCodePoint(parseInt(p, 16));
  return out;
}
const samples: string[] = ["hello", "你好，世界", "😀🎉🚀", "a😀b中c", "Ünïcödé", "\ud83d孤\ude00", "", "👨‍👩‍👧‍👦", "𝒳=𝒴+1"];
for (const s of samples) {
  const x = shift(s, 0x5a);
  const back = shift(x, -0x5a);
  const r1 = reverseUnits(reverseUnits(s));
  const r2 = reversePoints(reversePoints(s));
  const e = encode(s);
  console.log(s.length, x.length, back === s, r1 === s, r2 === s, reverseUnits(s) === reversePoints(s), decode(e) === s, e);
}
const key = 0x2603;
const secret = shift("机密：会议改到 3 点🕒", key);
let sum = 0;
for (let i = 0; i < secret.length; i++) sum = (sum + secret.charCodeAt(i)) % 65536;
console.log(secret.length, sum, shift(secret, -key));
const flip = shift("😀", 0x400);
console.log(flip.length, flip.charCodeAt(0).toString(16), flip.charCodeAt(1).toString(16), [...flip].length, shift(flip, -0x400) === "😀");
const swap = shift("😀", -0x0600);
console.log(swap.length, swap.charCodeAt(0).toString(16), swap.charCodeAt(1).toString(16), [...swap].length, shift(swap, 0x0600) === "😀", [...shift("😀😀", -0x0600)].length);
