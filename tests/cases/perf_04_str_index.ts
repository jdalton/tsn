// charCodeAt index: fetch directly when the loop condition proves it is in bounds; when it cannot be proven, still return NaN.
const text = "hello, world 0123456789";
const len = text.length;

// 1. Standard form: i < len or i < text.length
let h1 = 0;
for (let i = 0; i < len; i++) h1 = (h1 * 31 + text.charCodeAt(i)) % 1000003;
let h2 = 0;
for (let i = 0; i < text.length; i++) {
  const c = text.charCodeAt(i);
  if (c === 44) continue;
  if (c >= 48 && c <= 57) h2 = h2 * 10 + (c - 48);
  h2 = h2 % 1000000007;
}
console.log("plain", h1, h2);

// 2. Condition is <=: the last one goes out of bounds, getting NaN
let nanCount = 0;
let sum3 = 0;
for (let i = 0; i <= len; i++) {
  const c = text.charCodeAt(i);
  if (c !== c) nanCount++;
  else sum3 += c;
}
console.log("le", nanCount, sum3);

// 3. i changed inside the loop: may go out of bounds, may be a non-integer
let nan4 = 0;
let sum4 = 0;
for (let i = 0; i < len; i++) {
  if (i === 5) i += 30;
  const c = text.charCodeAt(i);
  if (c !== c) nan4++;
  else sum4 += c;
}
let sum4b = 0;
for (let i = 0; i < len; i++) {
  if (i === 2) i = i + 0.5;
  sum4b += text.charCodeAt(i);
}
console.log("moved", nan4, sum4, sum4b);

// 4. The string variable is replaced inside the loop, and the length variable is changed
let s5 = "abcdefghij";
let nan5 = 0;
let sum5 = 0;
for (let i = 0; i < s5.length; i++) {
  if (i === 3) s5 = "xyzw";
  const c = s5.charCodeAt(i);
  if (c !== c) nan5++;
  else sum5 += c;
}
let n6 = text.length;
let nan6 = 0;
for (let i = 0; i < n6; i++) {
  if (i === 0) n6 = n6 + 3;
  if (text.charCodeAt(i) !== text.charCodeAt(i)) nan6++;
}
console.log("changed", nan5, sum5, s5, nan6, n6);

// 5. The bound is the length of another string; the start is negative
const longer = text + text;
let nan7 = 0;
for (let i = 0; i < longer.length; i++) {
  if (text.charCodeAt(i) !== text.charCodeAt(i)) nan7++;
}
let nan8 = 0;
let sum8 = 0;
for (let i = -3; i < len; i++) {
  const c = text.charCodeAt(i);
  if (c !== c) nan8++;
  else sum8 += c;
}
console.log("other", nan7, nan8, sum8);

// 6. A function defined in the loop body is called later, after the loop ends
let gi = 0;
const later: (() => number)[] = [];
for (gi = 0; gi < len; gi++) {
  if (gi % 10 === 0) later.push(() => text.charCodeAt(gi));
}
let lateNan = 0;
for (let k = 0; k < later.length; k++) {
  const c = later[k]();
  if (c !== c) lateNan++;
}
console.log("after", gi, text.charCodeAt(gi), lateNan, text.charCodeAt(len - 1), text.charCodeAt(-1), text.charCodeAt(0.5), text.charCodeAt(NaN), text.charCodeAt(1e10));

// 7. Inside a function: parameter string, nested loop, empty string
function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j += 3) h = (h * 33 + s.charCodeAt(i) * s.charCodeAt(j)) % 1000000007;
  }
  return h;
}
function digits(s: string): number {
  let v = 0;
  const n = s.length;
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i);
    if (c < 48 || c > 57) return -1;
    v = v * 10 + (c - 48);
  }
  return v;
}
console.log("fn", hash(text), hash(""), hash("a"), digits("12345678901234567890123"), digits("42"), digits("4x2"), digits(""));

// 8. Non-ASCII length (counted in UTF-16 units): Han characters, letters with diacritics, surrogate pairs
const zh = "中文字符串";
const mixed = "aé😀b";
let units = 0;
for (let i = 0; i < mixed.length; i++) units++;
console.log("len", zh.length, mixed.length, units, "😀".length, (zh + mixed).length % 7);
