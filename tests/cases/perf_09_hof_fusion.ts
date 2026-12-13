// filter / map / reduce chains: when the callbacks have no side effects, fuse into a single pass; when they do, the order of each step must match JS.
interface Emp {
  id: number;
  dept: number;
  pay: number;
  name: string;
}
const emps: Emp[] = [];
for (let i = 0; i < 40; i++) emps.push({ id: i, dept: i % 5, pay: 1000 + ((i * 37) % 23) * 100, name: "e" + i });

// 1. Chains without side effects: various combinations
const a1 = emps.filter((e: Emp) => e.pay >= 2000).map((e: Emp) => e.pay * 2).reduce((a: number, v: number) => a + v, 0);
const a2 = emps.filter((e: Emp) => e.dept === 3).length;
const a3 = emps.map((e: Emp) => e.pay / 100).filter((p: number) => p % 2 === 0);
const a4 = emps.filter((e: Emp) => e.id % 2 === 1).filter((e: Emp) => e.dept !== 0).map((e: Emp) => e.name);
const a5 = emps.map((e: Emp) => e.id).map((n: number) => n * n).reduce((a: number, v: number) => (a + v) % 1009, 7);
const a6 = emps.filter((e: Emp) => e.pay > 3000).some((e: Emp) => e.dept === 4);
const a7 = emps.map((e: Emp) => e.pay).every((p: number) => p >= 1000);
const a8 = emps.filter((e: Emp) => e.pay > 99999).map((e: Emp) => e.id).length;
const a9 = emps.map((e: Emp) => e.name).reduce((a: string, v: string) => a + v.length, "L");
const a10 = emps.filter((e: Emp) => e.dept === 1).map((e: Emp) => ({ id: e.id, twice: e.pay * 2 }));
const a11 = emps.map((e: Emp) => e.dept).filter((d: number) => d > 2).length;
console.log("pure", a1, a2, a3.join(","), a4.join(","), a5, a6, a7, a8, a9, a10.length, a10[2].twice, a11);

// 2. Callbacks with side effects: run all callbacks of the previous step first, then those of the next step
const order: string[] = [];
const b1 = [1, 2, 3, 4]
  .filter((x: number) => {
    order.push("f" + x);
    return x % 2 === 0;
  })
  .map((x: number) => {
    order.push("m" + x);
    return x * 10;
  });
let calls = 0;
const b2 = [5, 6, 7].map((x: number) => {
  calls++;
  return x + calls;
}).filter((x: number) => x > calls).length;
let seen = 0;
const b3 = [1, 2, 3, 4, 5].filter((x: number) => x > 1).map((x: number) => {
  seen += x;
  return seen;
}).reduce((a: number, v: number) => a + v, 0);
console.log("impure", order.join(" "), b1.join(","), b2, calls, b3, seen);

// 3. What the later step reads is modified by the earlier step: cannot fuse
let limit = 0;
const c1 = [3, 1, 4, 1, 5, 9, 2, 6].filter((x: number) => {
  if (x > limit) limit = x;
  return true;
}).filter((x: number) => x * 2 > limit);
console.log("depends", c1.join(","), limit);

// 4. Callbacks that use the index parameter (the index is the position in the previous step's result)
const d1 = [10, 20, 30, 40, 50].filter((x: number) => x !== 30).map((x: number, i: number) => x + i);
const d2 = [10, 20, 30, 40, 50].map((x: number, i: number) => x * i).filter((x: number, i: number) => i % 2 === 0);
const d3 = [1, 2, 3, 4].filter((x: number) => x > 1).reduce((a: number, v: number, i: number) => a + v * i, 0);
console.log("index", d1.join(","), d2.join(","), d3);

// 5. Empty array, everything filtered out, only one step
const none: number[] = [];
const e1 = none.filter((x: number) => x > 0).map((x: number) => x * 2);
const e2 = [1, 2, 3].filter((x: number) => x > 5).map((x: number) => x * 2).reduce((a: number, v: number) => a + v, -1);
const e3 = [1, 2, 3].map((x: number) => x * 2);
const e4 = [1, 2, 3].filter((x: number) => x > 5).some((x: number) => x > 0);
const e5 = [1, 2, 3].filter((x: number) => x > 5).every((x: number) => x > 100);
console.log("empty", e1.length, e2, e3.join(","), e4, e5);

// 6. Callbacks capture outer variables, call Math, ternaries and nested objects
const factor = 3;
const base = { k: 2, bias: 0.5 };
const f1 = emps.filter((e: Emp) => e.dept < factor).map((e: Emp) => Math.floor(Math.sqrt(e.pay)) * base.k + base.bias).reduce((a: number, v: number) => (v > a ? v : a), 0);
const f2 = emps.map((e: Emp) => (e.id % 2 === 0 ? e.pay : -e.pay)).filter((p: number) => p < 0).length;
function insideFn(xs: number[], t: number): number {
  return xs.filter((x: number) => x > t).map((x: number) => x - t).reduce((a: number, v: number) => a + v, 0);
}
console.log("capture", f1, f2, insideFn([5, 1, 9, 3, 7], 4), insideFn([], 0));

// 7. A class property may be a getter: cannot be treated as side-effect-free
class Counter {
  hits: number = 0;
  get next(): number {
    this.hits++;
    return this.hits;
  }
}
const ctr = new Counter();
const g1 = [1, 1, 1].map((x: number) => x + ctr.next).filter((x: number) => x > ctr.hits - 2);
console.log("getter", g1.join(","), ctr.hits);
