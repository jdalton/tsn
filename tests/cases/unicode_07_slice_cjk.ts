// Tests slice: cut Chinese, kana, and diacritic text by code unit position; negative, overflowing, and swapped arguments.
const s = "北京市海淀区中关村大街27号";
console.log(s.slice(0, 3), s.slice(3, 6), s.slice(6));
console.log(s.slice(-3), s.slice(-5, -3), s.slice(2, -2));
console.log(s.slice(5, 2) === "", s.slice(100) === "", s.slice(-100, 2), s.slice(0, 100) === s);
console.log(s.slice() === s, s.slice(NaN, 2), s.slice(1.9, 3.1), s.slice(-0.5, 1));
const kana = "おはようございます";
for (let i = 0; i < kana.length; i += 3) console.log(kana.slice(i, i + 3));
const fr = "Élève très doué, ça va ?";
console.log(fr.slice(0, 5), fr.slice(6, 10), fr.slice(-6), fr.slice(-6).length);
const pieces: string[] = [];
let rest = "一二三四五六七八九十";
while (rest.length > 0) {
  pieces.push(rest.slice(0, 4));
  rest = rest.slice(4);
}
console.log(pieces.join("|"), pieces.length);
const mixed = "ab中文cd日本ef";
console.log(mixed.slice(2, 4), mixed.slice(4, 6), mixed.slice(6, 8), mixed.slice(1, 9).length);
console.log(mixed.slice(Infinity) === "", mixed.slice(-Infinity, 2), mixed.slice(0, -Infinity) === "");
