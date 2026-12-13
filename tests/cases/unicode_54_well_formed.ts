// Tests isWellFormed / toWellFormed (ES2024): whether there are lone surrogate code units and replacing them with the replacement character; also trimLeft / trimRight along the way.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const hi: string = "\uD83D";
const lo: string = "\uDE00";
const samples: string[] = ["", "plain ascii", "中文😀", hi, lo, "a" + hi, lo + "b", hi + lo, lo + hi, "x" + hi + "y" + lo + "z", "😀".slice(0, 1) + "中", "😀😀".slice(1, 3), "长一点的文字，里面有" + hi + "和" + lo + "，还有😀。"];
for (const s of samples) {
  const w = s.toWellFormed();
  console.log(s.length, s.isWellFormed(), w.isWellFormed(), w.length, units(w), w === s);
}
console.log((hi + lo).isWellFormed(), (hi + lo).toWellFormed() === "😀", (lo + hi).toWellFormed(), (lo + hi).toWellFormed().length);
let flags = "";
for (const x of "😀".split("")) flags += (x.isWellFormed() ? "T" : "F") + x.toWellFormed();
for (const x of [..."😀"]) flags += x.isWellFormed() ? "T" : "F";
console.log(flags, flags.length);
console.log("[" + "  左右  ".trimLeft() + "]", "[" + "  左右  ".trimRight() + "]", "[" + "\u3000全角\u3000".trimLeft().trimRight() + "]");
