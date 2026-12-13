// Tests sequential access over mixed text of several thousand characters: take code units one by one forward and backward, and compare results via checksums.
const parts: string[] = ["订单号 A", "：金额 ¥", "，备注「加急🚀」", "；客户 Zoë & José", "。\n", "ｆｕｌｌ　ｗｉｄｔｈ ", "αβγ ", "😀😁😂 "];
let text = "";
let seed = 2024;
for (let i = 0; i < 600; i++) {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  text += parts[seed % parts.length] + (seed % 1000);
}
const n = text.length;
console.log(n, text.slice(0, 30), text.slice(n - 12));
let h1 = 0;
for (let i = 0; i < n; i++) h1 = (h1 * 31 + text.charCodeAt(i)) % 1000000007;
let h2 = 0;
for (let i = n - 1; i >= 0; i--) h2 = (h2 * 131 + text.charCodeAt(i)) % 1000000007;
let h3 = 0;
let astral = 0;
for (let i = 0; i < n; i++) {
  const cp = text.codePointAt(i) ?? 0;
  h3 = (h3 * 31 + cp) % 1000000007;
  if (cp > 0xffff) astral++;
}
let h4 = 0;
for (let i = 0; i < n; i++) h4 = (h4 * 31 + text[i].charCodeAt(0) + text.charAt(i).length) % 1000000007;
console.log(h1, h2, h3, h4, astral);
let digits = 0;
let lines = 0;
let wide = 0;
for (let i = 0; i < n; i++) {
  const c = text.charCodeAt(i);
  if (c >= 48 && c <= 57) digits++;
  else if (c === 10) lines++;
  else if (c >= 0xff00 && c <= 0xffef) wide++;
}
console.log(digits, lines, wide);
let rebuilt = "";
for (let i = 0; i < n; i += 97) rebuilt += text.charAt(i);
console.log(rebuilt.length, rebuilt.slice(0, 20));
let step2 = 0;
for (let i = 0; i + 1 < n; i += 2) step2 = (step2 + text.charCodeAt(i) * 3 + text.charCodeAt(i + 1)) % 1000000007;
console.log(step2);
let count = 0;
for (const ch of text) count += ch.length === 2 ? 1 : 0;
console.log(count, count === astral);
