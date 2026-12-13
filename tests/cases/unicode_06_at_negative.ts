// Tests at: negative numbers count from the end, indexing is by code unit, and out of bounds is undefined.
const s = "春夏秋冬🌸";
console.log(s.at(0), s.at(3), s.at(-3), s.at(-7) ?? "无", s.at(7) ?? "无");
console.log(s.at(-1) === "\uDF38", s.at(-2) === "\uD83C", s.at(4) === "\uD83C");
console.log(s.at(1.7), s.at(-1.7) === "\uDF38", s.at(NaN), s.at(-0.2));
const last = s.at(-1);
const before = s.at(-2);
if (last !== undefined && before !== undefined) {
  console.log(before + last, (before + last).length, before.length + last.length);
}
const ascii = "abcdef";
console.log(ascii.at(-1), ascii.at(-6), ascii.at(-7) === undefined, ascii.at(5), ascii.at(6) === undefined);
const names: string[] = ["张伟", "王芳", "李娜", "Zoë", "Søren"];
let tails = "";
for (const n of names) tails += n.at(-1) ?? "?";
console.log(tails);
console.log("".at(0) === undefined, "".at(-1) === undefined);
