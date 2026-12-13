// Tests how a lone surrogate code unit cut out by slice behaves in various operations: repeat, padding, replace, casing, and trimming.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const e = "🎉";
const hi = e.slice(0, 1);
const lo = e.slice(1);
console.log(units(hi.repeat(3)), units(lo.repeat(2)), units((lo + hi).repeat(3)), (lo + hi).repeat(3).length, (lo + hi).repeat(3).indexOf(e));
console.log(units("ab".padStart(4, hi)), units("ab".padEnd(4, lo)), units(hi.padEnd(2, lo)), hi.padEnd(2, lo) === e, units(lo.padStart(2, hi)));
console.log(units(" " + hi + " "), units((" " + hi + " ").trim()), (" " + lo).trimStart() === lo, (hi + "\n").trimEnd() === hi);
console.log(units((hi + "a" + lo).toUpperCase()), units(("X" + lo + hi + "Y").toLowerCase()));
console.log(units(("a" + hi + "b").replace(hi, "-")), units(e.replace(hi, "x")), units(e.replace(lo, "y")), units(("p" + hi + lo + "q").replace(e, "!")));
console.log(units((hi + "," + lo).split(",").join("")), (hi + "," + lo).split(",").join("") === e, units((hi + lo + hi).split(hi).join("|")));
const halves = (e + e + e).split("");
console.log(halves.length, halves.join("") === e + e + e, halves.reverse().join("").length, units(halves.join("")));
const mid = ("x" + e + "y").substring(2, 4);
console.log(mid.length, units(mid), ("x" + e + "y").substr(1, 1) + mid === e + "y", ("x" + e + "y").at(1) === hi, ("x" + e + "y").at(-2) === lo);
let chain = "";
for (let i = 0; i < 4; i++) {
  chain = lo + chain + hi;
}
console.log(chain.length, units(chain), [...chain].length, chain.indexOf(e), (chain + chain).indexOf(e));
console.log(units((hi + lo).slice(1) + (hi + lo).slice(0, 1)), ((hi + lo).slice(1) + (hi + lo).slice(0, 1)).length, hi.concat(lo) === e, lo.concat(hi).length);
