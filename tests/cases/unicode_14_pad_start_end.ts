// Tests padStart / padEnd: the target length is in code units, the padding string can be non-ASCII, and can be truncated in the middle of a surrogate pair.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log("7".padStart(3, "０"), "42".padEnd(6, "・"), "abc".padStart(8, "═╗"), "abc".padEnd(8, "═╗"));
console.log("价格".padStart(6), "|" + "价格".padEnd(6) + "|", "价格".padStart(1), "价格".padEnd(2, "x"));
console.log("x".padStart(4, "😀").length, units("x".padStart(4, "😀")), units("x".padEnd(4, "😀")));
console.log("x".padStart(5, "😀"), "x".padEnd(5, "😀"), "😀".padStart(4, "ab"), "😀".padEnd(3, "-"));
console.log("abc".padStart(6, ""), "abc".padStart(NaN, "z"), "abc".padStart(-5, "z"), "abc".padStart(5.9, "z"), "abc".padEnd(4.2, "é"));
const rows: string[][] = [["商品", "数量", "单价"], ["苹果🍎", "12", "¥3.5"], ["Crème brûlée", "2", "€6"], ["寿司", "108", "¥1200"]];
for (const r of rows) {
  console.log(r[0].padEnd(14, "·") + r[1].padStart(5, " ") + r[2].padStart(8, " "));
}
const half = "ab".padEnd(5, "😀");
console.log(half.length, units(half), half.slice(0, 4), half.endsWith("\uD83D"));
const joined = "ab".padEnd(3, "😀") + "\uDE00";
console.log(joined.length, joined === "ab😀", units(joined));
