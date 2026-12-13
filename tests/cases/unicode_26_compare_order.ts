// Tests < > comparison: ordered by UTF-16 code unit; emoji (surrogate pairs starting with D800) sort before characters in U+E000..U+FFFF.
function cmp(a: string, b: string): string {
  return (a < b ? "<" : "") + (a > b ? ">" : "") + (a === b ? "=" : "") + (a <= b ? "≤" : "") + (a >= b ? "≥" : "");
}
console.log(cmp("a", "b"), cmp("b", "a"), cmp("a", "a"), cmp("", "a"), cmp("a", "ab"), cmp("ab", "a"));
console.log(cmp("中", "文"), cmp("a", "中"), cmp("é", "z"), cmp("Z", "a"), cmp("あ", "ア"), cmp("ア", "中"));
console.log(cmp("😀", "￿"), cmp("😀", ""), cmp("😀", "｡"), cmp("😀", "中"), cmp("😀", "퟿"), cmp("😀", "😁"));
console.log(cmp("x😀", "x～"), cmp("x～", "x😀"), cmp("😀a", "😀b"), cmp("𐀀", "￿"), cmp("\u{10ffff}", ""));
console.log(cmp("\uD83D", "😀"), cmp("😀", "\uD83D"), cmp("\uD83Dz", "😀"), cmp("\uD83D￿", "😀"), cmp("\uDE00", "😀"), cmp("\uD83D", "\uDE00"));
console.log(cmp("\uD83D", ""), cmp("\uDFFF", ""), cmp("\uD83D", "中"), cmp("a\uD83D", "a😀b"), cmp("a\uD83Dc", "a😀"));
const words: string[] = ["zebra", "😀", "￥", "中文", "Ärger", "apple", "", "𝒳", "éclair", "\uD83D", "ｚ", ""];
for (let i = 1; i < words.length; i++) {
  const cur = words[i];
  let j = i - 1;
  while (j >= 0 && words[j] > cur) {
    words[j + 1] = words[j];
    j--;
  }
  words[j + 1] = cur;
}
const shown: string[] = [];
for (const w of words) shown.push(w.length > 0 ? (w.codePointAt(0) ?? 0).toString(16) : "empty");
console.log(shown.join(" "));
let max = "";
let min = "￿";
for (const w of ["北京", "上海", "广州", "深圳", "Zürich", "😀城"]) {
  if (w > max) max = w;
  if (w < min) min = w;
}
console.log(max, min);
