// Tests cutting an emoji in half: you get a lone surrogate code unit of length 1, and rejoining yields the original.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const s = "a😀b";
const left = s.slice(0, 2);
const right = s.slice(2);
console.log(left.length, right.length, units(left), units(right));
console.log(left + right === s, (left + right).length, units(left + right));
console.log(right + left === s, units(right + left), (right + left).length);
const hi = s.slice(1, 2);
const lo = s.slice(2, 3);
console.log(hi.length, lo.length, hi + lo === "😀", lo + hi === "😀", (lo + hi).length);
console.log(hi === "\uD83D", lo === "\uDE00", hi < lo, hi === lo);
const many = "😀😁😂";
for (let i = 0; i <= many.length; i++) {
  const a = many.slice(0, i);
  const b = many.slice(i);
  console.log(i, a.length, b.length, a + b === many, units(many.substring(i, i + 1)));
}
let rebuilt = "";
for (let i = 0; i < many.length; i++) rebuilt += many.slice(i, i + 1);
console.log(rebuilt === many, rebuilt.length, rebuilt);
let reversed = "";
for (let i = many.length - 1; i >= 0; i--) reversed += many.charAt(i);
console.log(reversed.length, units(reversed), reversed === many);
const halves = many.substr(1, 4);
console.log(halves.length, units(halves), halves.slice(1, 3) === "😁");
