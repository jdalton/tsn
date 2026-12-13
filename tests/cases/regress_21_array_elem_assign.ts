// Bug (bug2 report 2.2, 2.6): when assigning to an array element, the value is not converted to the element's representation (a generic (T | undefined)[] does not compile to C, and storing undefined stores 0);
// writing to a[a.length] aborts; when the right-hand side makes the array grow, it writes into already-returned memory.
interface Box { id: number }
interface Item { name: string; qty: number }

// 1. (T | undefined)[] in a generic class.
class Ring<T> {
  private slots: (T | undefined)[] = [];
  private head: number = 0;
  private count: number = 0;
  private cap: number;
  constructor(cap: number) { this.cap = cap; for (let i = 0; i < cap; i++) this.slots.push(undefined); }
  put(v: T): void {
    const at = (this.head + this.count) % this.cap;
    this.slots[at] = v;
    if (this.count < this.cap) this.count++; else this.head = (this.head + 1) % this.cap;
  }
  take(): T | undefined {
    if (this.count === 0) return undefined;
    const v = this.slots[this.head];
    this.slots[this.head] = undefined;
    this.head = (this.head + 1) % this.cap;
    this.count--;
    return v;
  }
  size(): number { return this.count; }
}
const rb = new Ring<Box>(2);
rb.put({ id: 1 }); rb.put({ id: 2 }); rb.put({ id: 3 });
const t1 = rb.take(); const t2 = rb.take(); const t3 = rb.take();
console.log((t1 === undefined ? -1 : t1.id) + " " + (t2 === undefined ? -1 : t2.id) + " " + (t3 === undefined) + " " + rb.size());
const rn = new Ring<number>(3);
rn.put(0); rn.put(7);
const n1 = rn.take(); const n2 = rn.take(); const n3 = rn.take();
console.log(String(n1) + " " + String(n2) + " " + String(n3));
const rs = new Ring<string>(2);
rs.put(""); rs.put("b"); rs.put("c");
const s1 = rs.take(); const s2 = rs.take(); const s3 = rs.take();
console.log(String(s1) + "|" + String(s2) + "|" + String(s3));
const ri = new Ring<Item>(2);
ri.put({ name: "nut", qty: 3 });
const it1 = ri.take();
if (it1 !== undefined) { it1.qty += 1; console.log(it1.name + it1.qty); }

// 2. Non-generic nullable elements: store objects, store undefined / null, store 0 and empty strings (must not be confused with "no value").
const boxes: (Box | undefined)[] = [undefined, undefined, undefined];
const b7: Box = { id: 7 };
boxes[0] = b7;
boxes[2] = { id: 9 };
boxes[0] = undefined;
boxes[1] = b7;
console.log(boxes.map((b) => (b === undefined ? "-" : String(b.id))).join(","));
const nums: (number | undefined)[] = [1, 2, 3, 4];
nums[0] = undefined; nums[1] = 0; nums[3] = undefined;
console.log(nums.map((x) => String(x)).join(","));
const strs: (string | null)[] = ["x", "y", "z"];
strs[0] = null; strs[1] = "";
console.log(strs.map((x) => (x === null ? "null" : "[" + x + "]")).join(","));
const flags: (boolean | undefined)[] = [true, true, true];
flags[0] = false; flags[1] = undefined;
console.log(flags.map((x) => String(x)).join(","));
const mixed: (number | string)[] = [1, "a", 2];
mixed[0] = "z"; mixed[1] = 5;
console.log(mixed.map((x) => typeof x + ":" + String(x)).join(","));
const fns: ((x: number) => number)[] = [(x) => x + 1];
fns[0] = (x) => x * 10;
console.log(fns[0](4));

// 3. Writing at the end (index exactly equal to the length) is an append.
const grow: number[] = [];
grow[0] = 5;
grow[grow.length] = 6;
for (let i = grow.length; i < 20; i++) grow[i] = i * i;
console.log(grow.length + ":" + grow.join(","));
const words: string[] = [];
for (const w of "to be or not".split(" ")) words[words.length] = w.toUpperCase();
console.log(words.join("-"));
const table: number[][] = [];
for (let r = 0; r < 3; r++) { table[r] = []; for (let c = 0; c < 4; c++) table[r][c] = r * 10 + c; }
table[1][2] += 100; table[2][0] -= 1; table[0][3] *= 5;
console.log(table.map((row) => row.join(" ")).join(" / "));
const objs: Item[] = [];
objs[0] = { name: "a", qty: 1 };
objs[objs.length] = { name: "b", qty: 2 };
objs[0] = { name: "c", qty: objs[0].qty + objs[1].qty };
console.log(objs.map((o) => o.name + o.qty).join(","));

// 4. The right-hand side makes the same array grow (data moves): the position must be taken after the right-hand side is computed.
const live: number[] = [1, 2, 3];
function bump(): number { for (let i = 0; i < 500; i++) live.push(i); return 42; }
live[0] = bump();
live[1] += bump();
live[2] = live.push(9);
console.log(live[0] + " " + live[1] + " " + live[2] + " " + live.length);
const memo: number[] = [0, 1];
function fib(n: number): number { if (n < memo.length) return memo[n]; const v = fib(n - 1) + fib(n - 2); memo[n] = v; return v; }
const f40 = fib(40);
console.log(f40 + " " + memo.length);
const names: string[] = ["a", "b"];
function more(): string { for (let i = 0; i < 300; i++) names.push("n" + i); return "!"; }
names[1] += more();
const bang = more();
names[0] = bang + names.length;
console.log(names[0] + " " + names[1] + " " + names.length);

// 5. Compound assignment on elements: arithmetic, remainder, bitwise, string concatenation; the index is computed only once.
const cnt: number[] = [10, 20, 30, 40];
let calls = 0;
function at(i: number): number { calls++; return i; }
cnt[at(0)] += 5; cnt[at(1)] -= 5; cnt[at(2)] *= 2; cnt[at(3)] /= 8; cnt[at(0)] %= 4;
console.log(cnt.join(",") + " calls=" + calls);
const bits: number[] = [0, 0xff, 1, -16, -16];
bits[0] |= 5; bits[0] |= 2; bits[1] &= 0x0f; bits[1] ^= 0xa; bits[2] <<= 4; bits[3] >>= 2; bits[4] >>>= 28;
console.log(bits.join(","));
const acc: string[] = ["x", ""];
acc[0] += "y"; acc[0] += 1; acc[1] += true; acc[1] += acc[0];
console.log(acc.join("|"));
class Hist { bins: number[] = [0, 0, 0]; labels: string[] = []; add(v: number): void { this.bins[v % 3] += 1; this.labels[this.labels.length] = "v" + v; } }
const h = new Hist();
for (let i = 0; i < 10; i++) h.add(i);
console.log(h.bins.join(",") + " " + h.labels.length + " " + h.labels[9]);

// 6. The value of the assignment expression itself.
const chain: number[] = [0, 0];
let last = 0;
last = chain[0] = chain[1] = 7;
const opt: (number | undefined)[] = [1];
const got = (opt[0] = undefined);
console.log(last + " " + chain.join(",") + " " + String(got));
