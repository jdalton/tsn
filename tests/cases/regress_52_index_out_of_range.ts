// Bug: an out-of-bounds array read directly halts the program (Node gives undefined).
// 1. Minimal repro: read it out into a variable and compare with undefined.
const parts = "a b".split(" ");
const third = parts[2];
console.log("third " + (third === undefined));
console.log("third is " + third);
// 2. Optional columns: use the default when missing.
function note(line: string): string {
  const cols = line.split(",");
  const n = cols[3];
  return n === undefined ? "(none)" : n.length === 0 ? "(empty)" : n;
}
console.log(note("a,b,c,d"), note("a,b,c"), note("a,b,c,"));
// 3. Use directly in expressions: comparison, ??, ||, condition, typeof, concatenation, printing.
const nums: number[] = [10, 20, 30];
const strs: string[] = ["x", "y"];
console.log(nums[5] === undefined, nums[1] === undefined, nums[5] !== undefined, strs[9] == null);
console.log(nums[7] ?? -1, nums[0] ?? -1, strs[2] ?? "dflt", strs[1] ?? "dflt");
console.log(strs[4] || "empty", strs[0] || "empty");
if (nums[3]) console.log("has 3"); else console.log("no 3");
if (!strs[2]) console.log("no str 2");
console.log(typeof nums[9], typeof nums[0], typeof strs[9], typeof strs[0]);
console.log("v=" + strs[5], `t=${nums[4]}`, strs[1] + "!");
console.log(nums[3], strs[3], nums[2], strs[1]);
console.log(String(nums[4]), Number(strs[7]), Number(strs[0]), parseInt(strs[8]), isNaN(nums[6]));
// 4. The index is not a non-negative integer.
console.log(nums[-1] === undefined, nums[1.5] === undefined, nums[0.0], nums[nums.length] === undefined);
// 5. Object arrays, nested arrays.
interface P { name: string; age: number; city: string; zip: number; }
const ps: P[] = [{ name: "ann", age: 3, city: "x", zip: 1 }];
ps[0].age = 4;
const p1 = ps[1];
console.log(p1 === undefined ? "nobody" : p1.name);
const p0 = ps[0];
console.log(p0 === undefined ? "nobody" : p0.name + p0.age);
const grid: number[][] = [[1, 2], [3]];
const row = grid[2];
console.log(row === undefined, grid[1][1] === undefined, grid[0][1]);
console.log(ps[3] === undefined, ps[0] !== undefined);
interface Pt { x: number; y: number; }
const pts: Pt[] = [{ x: 1, y: 2 }];
console.log(pts[4] === undefined, pts[0] !== undefined, pts[0].x + pts[0].y);
// 6. A loop that stops via undefined at the end.
const toks = ["let", "x", "=", "1"];
let pos = 0;
let out = "";
while (toks[pos] !== undefined) { out += toks[pos] + "|"; pos += 1; }
console.log(out, pos);
let tk = toks[0];
let i = 0;
while (tk !== undefined) { i += 1; tk = toks[i]; }
console.log("count " + i);
// 7. Destructuring: array shorter than the pattern, with default values.
const [a, b, c] = "p,q".split(",");
console.log(a, b, c === undefined);
const [d = "dd", e = "ee", f = "ff"] = "1,2".split(",");
console.log(d, e, f);
const [n1 = 100, n2 = 200] = [7];
console.log(n1, n2);
// 8. String indexing.
const word = "hey";
console.log(word[0], word[3] === undefined, word[5] ?? "?", typeof word[9]);
const ch = word[7];
console.log(ch === undefined ? "end" : ch);
let k = 0;
let acc = "";
while (word[k] !== undefined) { acc = word[k] + acc; k++; }
console.log(acc);
// 9. Arrays of nullable and unknown elements.
const maybe: (number | undefined)[] = [1, undefined];
console.log(maybe[0], maybe[1], maybe[2], maybe[5] === undefined);
const anyv: unknown[] = [1, "two"];
console.log(typeof anyv[0], typeof anyv[1], typeof anyv[2], anyv[9] === undefined);
// 10. Write: an index equal to the length appends one at the end.
const zs: number[] = [5, 6];
zs[zs.length] = 7;
zs[3] = 8;
zs[0] = 4;
console.log(zs.join(","), zs.length);
const names: string[] = [];
for (let j = 0; j < 3; j++) names[j] = "n" + j;
console.log(names.join(","));
// 11. Pass to a nullable parameter, return from a nullable function.
function show(x?: number): string { return x === undefined ? "none" : "some " + x; }
console.log(show(nums[1]), show(nums[8]));
function at(xs: string[], i: number): string | undefined { return xs[i]; }
console.log(at(strs, 0), at(strs, 5));
// 12. Local variables in a function, used in a closure.
function firstLong(words: string[]): string {
  const w = words[0];
  const get = (): string => (w === undefined ? "<none>" : w);
  return get();
}
console.log(firstLong([]), firstLong(["zz"]));
