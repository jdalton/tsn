// The string fast paths encountering non-ASCII and surrogate pairs: positions are all computed in UTF-16 code units, with results byte-for-byte identical to Node.
function codes(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16) + (i + 1 < s.length ? "." : "");
  return out;
}

// 1. Appending: ASCII and non-ASCII appended together, half a surrogate pair appended in two steps must combine into one character
let s = "";
for (let i = 0; i < 6; i++) {
  s += "ab" + i;
  if (i % 2 === 1) s += "中";
  if (i === 2) s += "\ud83d";
  if (i === 3) s = s + "\ude00" + "!";
}
let hi = "x\ud83d";
hi += "\ude00";
let lone = "tail\ud83d";
lone += "A";
lone += "\ude00";
let long = "";
for (let i = 0; i < 40; i++) long += i % 7 === 3 ? "é" : "z";
long += "😀";
long += "\ud83d";
long += "\ude0a" + long.length;
console.log("append", s, s.length, codes(hi), hi.length, hi === "x😀", codes(lone), lone.length, long.length, long.slice(38), codes(long.slice(-6)));

// 2. Concatenation and templates: segments containing Han characters, emoji, half a surrogate pair
const zh = "汉字";
const emoji = "😀";
const half1 = "\ud83d";
const half2 = "\ude00";
const n = 42;
const c1 = zh + n + emoji + "-" + half1 + half2 + "|" + true;
const c2 = `${zh}${n}${emoji}:${half1}${half2}:${zh.length + emoji.length}`;
const c3 = "a" + half1 + ("" + half2) + n + half1;
console.log("concat", c1, c1.length, c2, c2.length, codes(c3), c3.length, [zh, emoji, half1].join(half2).length, [half1, half2].join("") === emoji);

// 3. Fetching code units by index in a loop (condition i < s.length): non-ASCII long strings, short strings, ones with surrogate pairs
const texts: string[] = ["plain ascii text", "naïve café", "日本語のテキスト、長めの文字列です。", "a😀b😀c", emoji, "", "\ud83dxx\ude00", "x".repeat(300) + "中" + "y".repeat(300) + "😀"];
let report = "";
for (let k = 0; k < texts.length; k++) {
  const t = texts[k];
  let h = 7;
  let surr = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdfff) surr++;
    h = (h * 31 + c) % 1000000007;
  }
  let back = 0;
  for (let i = t.length - 1; i >= 0; i--) back = (back * 17 + t.charCodeAt(i)) % 1000003;
  report += t.length + ":" + h + ":" + surr + ":" + back + " ";
}
console.log("scan", report);

// 4. The index is a computed integer, a shadowed variable, or out of bounds
const mixed = "ab中😀cd";
let idx = 0;
let seq = "";
const jumps: number[] = [2, 3, 4, 5, 0, 6, 1, 7, 9];
for (let k = 0; k < jumps.length; k++) {
  idx = jumps[k];
  seq += mixed.charCodeAt(idx) + "," + mixed.charCodeAt(idx + 1) + "," + mixed.charCodeAt(k) + " ";
}
let hsum = 5;
for (let k = 0; k < 10; k++) {
  hsum = (hsum * 33 + mixed.charCodeAt(k % 8) + mixed.length) % 1000000007;
  if (hsum !== hsum) hsum = k;
}
console.log("index", seq, hsum, mixed.charCodeAt(mixed.length - 1), mixed.charCodeAt(mixed.length));

// 5. indexOf / slice positions are integers: return value and start are both in code units
const hay = "αβγ😀δ😀εabc😀αβγ";
const k1 = hay.indexOf("😀");
const k2 = hay.indexOf("😀", k1 + 1);
const k3 = hay.indexOf("😀", k1 + 2);
const k4 = hay.indexOf("abc", 3);
const k5 = hay.indexOf("αβγ", 1);
let p = 0;
let found = "";
while (true) {
  const k = hay.indexOf("😀", p);
  if (k < 0) break;
  found += k + ":" + hay.slice(k, k + 2) + ":" + codes(hay.slice(k + 1, k + 3)) + " ";
  p = k + 2;
}
console.log("find", k1, k2, k3, k4, k5, found, hay.slice(3, 5), hay.slice(-3), hay.slice(4, 4 + 1).length, codes(hay.slice(k1 + 1, k1 + 2)), hay.slice(k4, k4 + 3), hay.length);
