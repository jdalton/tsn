// Tests charCodeAt: the value of each code unit in mixed text; emoji are two surrogate code units; out of bounds is NaN.
function codes(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
console.log(codes("Aé中😀"));
console.log(codes("日本語"));
console.log(codes("café"));
console.log(codes("👍🏽"));
console.log(codes("ÿĀ߿ࠀ￿"));
const s = "价格：¥128.50 / €16";
let sum = 0;
let digits = 0;
for (let i = 0; i < s.length; i++) {
  const c = s.charCodeAt(i);
  sum += c;
  if (c >= 48 && c <= 57) digits++;
}
console.log(sum, digits, s.length);
console.log(isNaN(s.charCodeAt(-1)), isNaN(s.charCodeAt(s.length)), isNaN(s.charCodeAt(1000)));
console.log(s.charCodeAt(0.7), s.charCodeAt(NaN), s.charCodeAt(-0.9), s.charCodeAt(2.999));
const e = "😀";
console.log(e.charCodeAt(0), e.charCodeAt(1), isNaN(e.charCodeAt(2)));
console.log(e.charCodeAt(0) === 0xd83d, e.charCodeAt(1) === 0xde00);
