// Tests repeat: repeating non-ASCII strings counts length in code units; repeating a string with half a surrogate at each end merges at the seam.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log("哈".repeat(5), "ab中".repeat(3), "😀".repeat(3), "=".repeat(0) === "", "é".repeat(1));
console.log("哈".repeat(5).length, "😀".repeat(3).length, "👨‍👩‍👧".repeat(2).length, "".repeat(1000).length);
console.log("ね".repeat(2.9), "ね".repeat(NaN) === "", "ね".repeat(0.5) === "", "ね".repeat(-0.5) === "");
const seam = "\uDE00x\uD83D";
const r = seam.repeat(3);
console.log(seam.length, r.length, units(r), r.indexOf("😀"), r.lastIndexOf("😀"));
const bar = "█".repeat(7) + "░".repeat(3);
console.log(bar, bar.length, bar.indexOf("░"));
let tree = "";
for (let i = 1; i <= 4; i++) tree += " ".repeat(4 - i) + "🌲".repeat(i) + "\n";
console.log(tree + "树高", tree.length);
const big = "数据".repeat(2000);
console.log(big.length, big.charAt(3999), big.charAt(2500), big.slice(1998, 2002), big.lastIndexOf("数"));
