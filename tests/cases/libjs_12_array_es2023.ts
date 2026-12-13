// Testing array toReversed and toSorted (ES2023): number and string elements, plus empty arrays, negatives, and the original array left unchanged.
const nums: number[] = [3, 1, 2];
console.log(nums.toReversed().join(","), nums.join(","));
const words: string[] = ["b", "a", "c"];
console.log(words.toReversed().join(""), words.join(""));
const empty: number[] = [];
console.log(empty.toReversed().length, empty.length);
const one: string[] = ["x"];
console.log(one.toReversed().join(","), one.toReversed().length);
const neg: number[] = [-0, NaN, -1.5, 0];
const rev = neg.toReversed();
console.log(rev[0], rev[1], rev[2], rev[3]);

const a: number[] = [10, 9, 1, 100];
console.log(a.toSorted().join(","), a.join(","));
const b: string[] = ["b", "A", "a", "B"];
console.log(b.toSorted().join(","), b.join(","));
console.log(empty.toSorted().length);
const c: number[] = [5, 3, 9, 1];
console.log(c.toSorted((x, y) => x - y).join(","), c.toSorted((x, y) => y - x).join(","), c.join(","));
const d: string[] = ["pear", "fig", "plum"];
console.log(d.toSorted((x, y) => x.length - y.length).join("|"), d.join("|"));
const e: number[] = [-1, -2, 0];
console.log(e.toSorted((x, y) => x - y).join(","), e.toSorted((x, y) => Math.abs(x) - Math.abs(y)).join(","));
const f: number[] = [1, 1, 2];
console.log(f.toSorted().join(","), f.toSorted((x, y) => x - y).length);
