// Values read by index (possibly out of bounds) placed in various positions: comparison, condition, &&, ||, ??, templates, typeof, nullable parameters and return values, stored in variables, string indexing, loops.
const nums: number[] = [3, 0, 7];
const strs: string[] = ["a", "", "c"];
const flags: boolean[] = [true, false];
interface Item { id: number; name: string; tags: string[]; note: string; extra: number; }
const items: Item[] = [{ id: 1, name: "one", tags: ["x"], note: "", extra: 0 }];
class Box { v: number; constructor(v: number) { this.v = v; } }
const boxes: Box[] = [new Box(5)];
const handlers: ((n: number) => number)[] = [(n: number): number => n + 1];
// Equality comparison.
console.log(nums[0] === nums[5], nums[5] === nums[6], nums[1] === 0, nums[9] == null, strs[1] === "", strs[7] !== "x");
console.log(flags[0] === true, flags[5] === true, flags[5] === undefined, flags[1] === false);
console.log(items[0] === items[0], items[3] === undefined, boxes[2] === undefined, boxes[0] !== undefined);
// As a condition, &&, ||, ternary.
console.log(nums[1] ? "t" : "f", nums[2] ? "t" : "f", nums[8] ? "t" : "f", strs[1] || "empty", strs[9] || "none", strs[0] || "?");
if (strs[2] && strs[2].length > 0) console.log("has c");
if (!(strs[5] && strs[5].length > 0)) console.log("no 5");
if (flags[9]) console.log("bad"); else console.log("flag 9 falsy");
console.log(!flags[7], !flags[0], flags[4] ?? true, flags[1] ?? true);
if (items[4] === undefined || items[4].name === "") console.log("no item 4");
if (items[0] !== undefined && items[0].name === "one") console.log("item 0 ok");
if (handlers[0] !== undefined) console.log(handlers[0](1));
if (handlers[3] === undefined) console.log("no handler 3");
// ??, templates, typeof.
let cur = 10;
cur = nums[2] ?? cur;
cur = nums[20] ?? cur;
console.log(cur, `${strs[8] ?? "-"}|${strs[0] ?? "-"}|${nums[9] ?? -1}`, typeof strs[4] === "string", typeof nums[0] === "number");
// Pass to a nullable parameter, a ternary giving T | undefined, return from a function.
function show(s?: string): string { return s === undefined ? "<u>" : "<" + s + ">"; }
function head(xs: number[]): number | undefined { return xs.length > 0 ? xs[0] : undefined; }
function second(xs: string[]): string | undefined { const s = xs[1]; return s; }
function third(xs: string[]): string | undefined { return xs[2]; }
console.log(show(strs[0]), show(strs[6]), head(nums), head([]), second(["p"]), second(["p", "q"]), third(strs), third([]));
// Store in a variable and use later: comparison, printing, concatenation.
const item = items[2];
const box = boxes[0];
const n9 = nums[9];
const n0 = nums[0];
console.log(item === undefined ? "no item" : item.name, box === undefined ? -1 : box.v, n9 === undefined, n0 === undefined ? -1 : n0 + 1);
console.log(n9, "n9=" + n9, `${n0}`);
// String indexing.
const s = "ab1";
console.log(s[0] === "a", s[3] === undefined, s[2] >= "0" && s[2] <= "9", s[9] === "x", (s[9] ?? "end") + s[1]);
let digits = 0;
for (let i = 0; s[i] !== undefined; i++) if (s[i] >= "0" && s[i] <= "9") digits++;
console.log(digits);
// Typical patterns in loops.
let longest = "";
for (let i = 0; i < strs.length + 2; i++) {
  const w = strs[i];
  if (w === undefined) continue;
  if (w.length >= longest.length) longest = w;
}
console.log("longest " + longest);
let total = 0;
for (let i = 0; nums[i] !== undefined; i++) total += nums[i];
console.log(total);
const pairs: string[] = [];
for (let i = 0; i < nums.length; i++) {
  const next = nums[i + 1];
  pairs.push(nums[i] + (next === undefined ? "$" : ">" + next));
}
console.log(pairs.join(" "));
