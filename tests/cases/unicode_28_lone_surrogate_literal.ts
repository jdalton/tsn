// Tests a lone surrogate code unit written literally in source: a literal like "\uD83D" - length, comparison, search, and concatenation.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const hi: string = "\uD83D";
const lo: string = "\uDE00";
const both: string = "\uD83D\uDE00";
console.log(hi.length, lo.length, both.length, both === "😀", hi + lo === both, hi + lo === "😀", lo + hi === both);
console.log(units(hi), units(lo), units(both), units(lo + hi), (lo + hi).length);
console.log(hi.charCodeAt(0), lo.charCodeAt(0), hi.codePointAt(0), both.codePointAt(0), both.codePointAt(1), (lo + hi).codePointAt(0));
console.log("😀".startsWith(hi), "😀".endsWith(lo), "😀".indexOf(lo), "😀".indexOf(hi), "😀".includes(lo + hi), "😀😀".includes(lo + hi), "😀😀".indexOf(lo + hi));
console.log(hi === "\uD83D", hi === "\uD83C", hi < lo, hi === lo, hi === "😀".charAt(0), lo === "😀"[1], hi !== "😀".slice(0, 1));
const text = `前${hi}中${lo}后`;
console.log(text.length, units(text), text.indexOf(hi), text.indexOf(lo), text.split(hi).length, text.split(lo)[1].length);
const glued = `${hi}${lo}`;
console.log(glued.length, glued === "😀", `a${hi}` + `${lo}b` === "a😀b", ("a" + hi + lo + "b").length);
let s = "";
for (let i = 0; i < 3; i++) s += hi;
for (let i = 0; i < 3; i++) s += lo;
console.log(s.length, units(s), s.indexOf("😀"), [...s].length);
const arr: string[] = [hi, lo, hi, lo];
console.log(arr.join("").length, arr.join("") === "😀😀", arr.join(",").length, units(arr.join("-")));
console.log("\uD800\uDC00" === "𐀀", "\uDBFF\uDFFF" === "\u{10FFFF}", "\uD800".length, "\uDFFF".length, "\uD800\uD800".length, "\uDC00\uDC00".length, "a\uD83D\uDE00b".length, "\uD83D\uDE00\uD83D\uDE00" === "😀😀");
