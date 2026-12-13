// Tests random access over mixed text of several thousand characters: fetch code units, slice, and search at pseudo-random positions, comparing results via checksums.
const parts: string[] = ["数据", "data ", "Ünï ", "😀", "𝒳𝒴 ", "，", "カナ", "0123456789 ", "é", "\n"];
let text = "";
let seed = 7;
function next(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor(seed / 65536) % n;
}
for (let i = 0; i < 1500; i++) text += parts[next(parts.length)];
const n = text.length;
console.log(n, [...text].length);
let h = 0;
for (let k = 0; k < 5000; k++) {
  const i = next(n);
  h = (h * 31 + text.charCodeAt(i)) % 1000000007;
}
console.log(h);
let h2 = 0;
for (let k = 0; k < 2000; k++) {
  const i = next(n);
  const cp = text.codePointAt(i) ?? 0;
  const ch = text.charAt(i);
  h2 = (h2 * 31 + cp + ch.length * 7 + text[i].charCodeAt(0)) % 1000000007;
}
console.log(h2);
let h3 = 0;
for (let k = 0; k < 800; k++) {
  const a = next(n);
  const len = next(40);
  const piece = text.slice(a, a + len);
  h3 = (h3 * 31 + piece.length) % 1000000007;
  for (let j = 0; j < piece.length; j++) h3 = (h3 * 31 + piece.charCodeAt(j)) % 1000000007;
  const sub = text.substring(a + len, a);
  if (sub !== piece) h3 += 1;
}
console.log(h3);
let h4 = 0;
for (let k = 0; k < 400; k++) {
  const from = next(n);
  const needle = parts[next(parts.length)];
  const p = text.indexOf(needle, from);
  const back = next(n);
  const q = text.lastIndexOf(needle, back);
  h4 = (h4 * 31 + p + 1 + (q + 1) * 3) % 1000000007;
  if (p >= 0 && text.slice(p, p + needle.length) !== needle) h4 += 1000;
  if (q >= 0 && !text.startsWith(needle, q)) h4 += 2000;
}
console.log(h4);
let far = 0;
for (let k = 0; k < 300; k++) {
  far = (far + text.charCodeAt(k * 7 % n) + text.charCodeAt(n - 1 - (k * 13 % n)) + text.charCodeAt(Math.floor(n / 2) + (k % 50))) % 1000000007;
}
console.log(far, text.at(-1), text.charCodeAt(n - 1), text.charCodeAt(0));
