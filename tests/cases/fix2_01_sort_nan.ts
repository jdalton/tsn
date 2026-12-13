// When sort's comparator returns NaN ((a, b) => a - b hitting NaN), the order must match Node (see the original at
// cases-bug8/bug8_14_neg_zero_nan). Node (V8's TimSort) treats a NaN comparison result as +0, and this file uses the same algorithm.
const a: number[] = [3, Number.NaN, 1, -1, Infinity];
const b = a.slice();
b.sort((x, y) => x - y);
console.log(b.join(","), b.length);

const c: number[] = [5, Number.NaN, 2, Number.NaN, 9, 1, -0];
console.log(c.slice().sort((x, y) => x - y).join(","));
console.log(c.slice().sort().join(","));

// A comparator that does not satisfy transitivity (sort by length, returning 0 for equal lengths)
const words: string[] = ["bb", "a", "ccc", "dd", "e", "ffff", "g"];
console.log(words.slice().sort((x, y) => x.length - y.length).join(","));

// Already sorted / fully reversed / many equal elements
const asc: number[] = [];
const desc: number[] = [];
for (let i = 0; i < 40; i++) {
  asc.push(i);
  desc.push(39 - i);
}
console.log(asc.slice().sort((x, y) => x - y).join(","));
console.log(desc.slice().sort((x, y) => x - y).join(","));
const same: number[] = [];
for (let i = 0; i < 12; i++) same.push(7);
console.log(same.slice().sort((x, y) => x - y).join(","));
console.log([0, -0, 0, -0].sort((x, y) => x - y).map((v) => 1 / v).join(","));
