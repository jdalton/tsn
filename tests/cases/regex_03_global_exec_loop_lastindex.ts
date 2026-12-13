// Test the exec loop with g and lastIndex: find amounts one by one in a text and sum them.
const text = "apples $12.50, pears $3, melon $105.25; refund -$4.75 and tip $0.5";
const priceRe = /(-?)\$(\d+)(?:\.(\d+))?/g;

let sum = 0;
let count = 0;
let m: RegExpExecArray | null;
console.log("start lastIndex", priceRe.lastIndex);
while ((m = priceRe.exec(text)) !== null) {
  const sign = m[1] === "-" ? -1 : 1;
  const frac = m[3] === undefined ? 0 : Number("0." + m[3]);
  const value = sign * (Number(m[2]) + frac);
  sum += value;
  count++;
  console.log(count, m[0], "at", m.index, "next", priceRe.lastIndex, "value", value);
}
console.log("after loop lastIndex", priceRe.lastIndex);
console.log("count", count, "sum", sum);

// Set lastIndex manually: continue searching from a specified position.
priceRe.lastIndex = 20;
const later = priceRe.exec(text);
console.log(later ? later[0] : "none", priceRe.lastIndex);
priceRe.lastIndex = 1000;
console.log(priceRe.exec(text) === null, priceRe.lastIndex);

// A regex without g: lastIndex does not change, and each search starts from the beginning.
const first = /\$\d+/;
console.log(first.exec(text)![0], first.lastIndex, first.exec(text)![0], first.lastIndex);
