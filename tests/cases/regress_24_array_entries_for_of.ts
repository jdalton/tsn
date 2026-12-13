// bug2 report section 3's "calling .entries() not supported yet": for (const [i, v] of xs.entries()), for (const i of xs.keys()).
const arr = ["a", "b", "c"];
for (const [i, v] of arr.entries()) console.log(i, v);
const lines: string[] = [];
for (const i of arr.keys()) lines.push(String(i * 10));
console.log(lines.join(","));
interface Item { name: string; qty: number }
const items: Item[] = [{ name: "nut", qty: 2 }, { name: "bolt", qty: 0 }, { name: "gear", qty: 5 }];
let total = 0;
for (const [idx, it] of items.entries()) {
  if (it.qty === 0) continue;
  total += it.qty * (idx + 1);
  if (idx === 1) break;
}
console.log(total);
// Only the index, only the element, nested, with labels.
const nums = [5, 6, 7];
let s = 0;
for (const [i] of nums.entries()) s += i;
for (const [, v] of nums.entries()) s += v;
console.log(s);
const grid = [[1, 2], [3, 4]];
const cells: string[] = [];
outer: for (const [r, row] of grid.entries()) {
  for (const [c, v] of row.entries()) {
    if (v === 4) break outer;
    if (c === 1) continue outer;
    cells.push(r + ":" + c + "=" + v);
  }
}
console.log(cells.join(" "));
// Elements added to the array during the loop are also visited; closures capture their own index for each iteration.
const grow = [1];
const fns: (() => number)[] = [];
for (const [i, v] of grow.entries()) {
  if (grow.length < 4) grow.push(v * 2);
  fns.push(() => i * 100 + v);
}
console.log(grow.join(","), fns.map((f) => f()).join(","));
function indexOfMax(xs: number[]): number { let best = -1; let bestV = -Infinity; for (const [i, v] of xs.entries()) { if (v > bestV) { bestV = v; best = i; } } return best; }
console.log(indexOfMax([3, 9, 2]), indexOfMax([]));
