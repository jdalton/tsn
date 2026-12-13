// K1: for writes like num = num * 10 + d, the variable's bound is set tighter than +/-2^50; going out of bounds still switches to the F64 version, with results matching Node
function parse(s: string): number {
  let num = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    num = num * 10 + (c - 48);
  }
  return num;
}
console.log(parse("12345"));
console.log(parse("123456789012345"));
console.log(parse("1234567890123456789"));
console.log(parse("99999999999999999999999"));

let total = 0;
let cur = 0;
const text = "17,4503599627370496,9007199254740993,88\n";
for (let i = 0; i < text.length; i++) {
  const c = text.charCodeAt(i);
  if (c === 44 || c === 10) {
    total += cur;
    cur = 0;
  } else {
    cur = cur * 10 + (c - 48);
  }
}
console.log(total, cur);
