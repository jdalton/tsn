// Tests String.fromCharCode: build a string by code units, adjacent high/low surrogates combine into one character, and arguments are first converted to integers and then taken modulo 65536.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log(String.fromCharCode(72, 105), String.fromCharCode(20013, 25991), String.fromCharCode(0x3042, 0x3044, 0x3046), String.fromCharCode(233));
console.log(String.fromCharCode(0xd83d, 0xde00), String.fromCharCode(0xd83d, 0xde00).length, String.fromCharCode(0xd83d, 0xde00) === "😀");
console.log(String.fromCharCode().length, String.fromCharCode(65.9), String.fromCharCode(65536 + 66), String.fromCharCode(-65469), units(String.fromCharCode(NaN, Infinity, -1)));
const hi = String.fromCharCode(0xd83d);
const lo = String.fromCharCode(0xde00);
console.log(hi.length, lo.length, units(hi), units(lo), hi + lo === "😀", (hi + lo).length, units(lo + hi));
console.log(units(String.fromCharCode(0xde00, 0xd83d)), units(String.fromCharCode(0xd83d, 0xd83d, 0xde00, 0xde00)), String.fromCharCode(0xd83d, 0xd83d, 0xde00, 0xde00).length);
let alphabet = "";
for (let c = 0x3b1; c <= 0x3c9; c++) alphabet += String.fromCharCode(c);
console.log(alphabet, alphabet.length);
const codes: number[] = [0x4f60, 0x597d, 0xff0c, 0x4e16, 0x754c, 0xd83c, 0xdf0f];
console.log(String.fromCharCode(...codes), String.fromCharCode(...codes).length);
function rot(s: string, by: number): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += String.fromCharCode(s.charCodeAt(i) + by);
  return out;
}
const secret = rot("密码：сезам öffne dich", 3);
console.log(secret, rot(secret, -3), rot(secret, -3) === "密码：сезам öffne dich");
let built = "";
const src = "a😀中";
for (let i = 0; i < src.length; i++) built += String.fromCharCode(src.charCodeAt(i));
console.log(built === src, built.length, built);
