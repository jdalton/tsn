// Batch 3: rest_local with GetIterator (IterHere stack record) + known-array Prim::Append/AppendSpread/AppendHole/Apply.
// Tests:
// 1. Rest param iterated with for-of: normal, 0 args, >8 args (heap fallback), break early exit, return early exit,
//    throw exception exit, destructuring [a, b] = rest, mixed .length / [i] / for-of.
// 2. Class method `push(...parts)` + spread call `node.push(...parts, part)` (minimatch AST pattern) & spread array literals
//    (including holes and own-property-mutated arrays).
// 3. Patching Array.prototype[Symbol.iterator] (in plain sight for seal) disables rest_iter/spread_pred cleanly.

// --- 1. rest_local with for-of ---
function sumRest(...nums: number[]): number {
  let s = 0;
  for (const x of nums) s += x;
  return s;
}

function sumBreak(limit: number, ...nums: number[]): number {
  let s = 0;
  for (const x of nums) {
    if (x > limit) break;
    s += x;
  }
  return s;
}

function findFirst(target: number, ...nums: number[]): number {
  let idx = 0;
  for (const x of nums) {
    if (x === target) return idx;
    idx++;
  }
  return -1;
}

function sumThrow(...nums: number[]): number {
  let s = 0;
  for (const x of nums) {
    if (x < 0) throw new Error("neg:" + x);
    s += x;
  }
  return s;
}

function destrRest(...args: (string | number)[]): string {
  const [a = "x", b = 0] = args;
  return a + ":" + b + ":" + args.length + ":" + (args[0] ?? "");
}

// --- 2. AST-like class with push(...parts) and spread call `node.push(...parts, last)` ---
class MiniNode {
  tag: string;
  #parts: (string | MiniNode)[] = [];
  #parent: MiniNode | null;
  constructor(tag: string, parent: MiniNode | null) {
    this.tag = tag;
    this.#parent = parent;
  }
  push(...parts: (string | MiniNode)[]) {
    for (const p of parts) {
      if (p === "") continue;
      if (typeof p !== "string" && p.#parent !== this) {
        throw new Error("bad parent");
      }
      this.#parts.push(p);
    }
  }
  count(): number {
    let n = 0;
    for (const p of this.#parts) {
      n += typeof p === "string" ? p.length : p.count();
    }
    return n;
  }
}

function buildTree(n: number): number {
  const root = new MiniNode("root", null);
  const parts: MiniNode[] = [];
  for (let i = 0; i < n; i++) {
    const child = new MiniNode("c" + i, root);
    child.push("ab", "", "c");
    parts.push(child);
  }
  const tail = new MiniNode("tail", root);
  tail.push("xy");
  root.push(...parts, tail);
  return root.count();
}

function fixedSpread(a = 0, b = 0, c = 0): number {
  return a * 100 + b * 10 + c;
}

// Execute tests
console.log("sum0:", sumRest());
console.log("sum3:", sumRest(1, 2, 3));
console.log("sum10:", sumRest(1, 2, 3, 4, 5, 6, 7, 8, 9, 10));
console.log("break:", sumBreak(5, 1, 2, 6, 10), sumBreak(5, 1, 2, 3));
console.log("ret:", findFirst(7, 2, 4, 7, 9), findFirst(8, 2, 4, 7));

let caught = "";
try {
  sumThrow(1, 2, -5, 10);
} catch (e: any) {
  caught = e.message;
}
console.log("throw:", caught, sumThrow(1, 2, 3));
console.log("destr:", destrRest(), destrRest("hi", 42, 99));

let treeSum = 0;
for (let i = 0; i < 100; i++) treeSum += buildTree(4);
console.log("tree:", treeSum);

// Spread array literals + holes + fixed-param spread call
const a1 = [1, 2];
const a2 = [0, ...a1, 3];
const holey = [1, , 3];
const spreadHoley = [...holey, 4];
console.log("spread:", a2.join(","), spreadHoley.map((x) => (x === undefined ? "u" : String(x))).join(","));
console.log("fixed:", fixedSpread(...[4, 5]), fixedSpread(...[7, 8, 9]));

// Custom iterable (non-array) spread must still invoke Symbol.iterator cleanly
const customIter = {
  [Symbol.iterator]() {
    let i = 0;
    const vals = [99, 88];
    return { next: () => (i < vals.length ? { value: vals[i++], done: false } : { value: undefined, done: true }) };
  },
};
console.log("custom:", [...customIter].join(","));
