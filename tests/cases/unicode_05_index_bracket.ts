// Tests s[i]: non-ASCII strings are indexed by code unit; out-of-bounds and non-integer indices give undefined.
const word = "红茶☕加糖";
let line = "";
for (let i = 0; i < word.length; i++) line += word[i] + "/";
console.log(line);
console.log(word[0], word[2], word[word.length - 1]);
console.log(word[word.length] === undefined, word[-1] === undefined, word[99] === undefined);
console.log(word[1.5] === undefined, word[NaN] === undefined, word[0] === "红");
const e = "x😀y";
const hi = e[1];
const lo = e[2];
console.log(hi.length, lo.length, hi + lo === "😀", hi === "\uD83D", lo === "\uDE00");
console.log(hi.charCodeAt(0), lo.charCodeAt(0));
let stars = 0;
const text = "★☆★★☆";
for (let i = 0; i < text.length; i++) {
  if (text[i] === "★") stars++;
}
console.log(stars);
const past = text[10];
console.log(past === undefined, past ?? "没有", "值是" + text[7]);
const first = text[0];
console.log(first, first === "★", first.length);
let scanned = 0;
let pos = 0;
while (text[pos] !== undefined) {
  scanned++;
  pos++;
}
console.log(scanned, pos);
