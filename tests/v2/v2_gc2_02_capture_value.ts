export {};
// captured variables that cannot change once captured are captured by value (src/mir_capval.rs); the others stay cells

// a const captured after its initialization; numbers (a denormal, -0, NaN), strings, objects
function consts(n: number) {
  const tiny = 5e-324, negz = -0, nan = NaN, s = "s" + n, o = { n };
  const fs: (() => unknown)[] = [];
  for (let i = 0; i < 3; i++) fs.push(() => [tiny, Object.is(negz, -0), nan, s, o.n, i]);
  const junk: unknown[] = [];
  for (let k = 0; k < 2000; k++) junk.push({ k, s: "x" + k });   // collections while the closures hold the values
  return fs.map((f) => JSON.stringify(f())).join(" ");
}
console.log(consts(7));

// a let assigned once after the closure is made: the closure must see the change
function late() {
  let x: number | undefined;
  const get = () => x;
  const before = get();
  x = 42;
  return [before, get()];
}
console.log(late());

// assigned on one path only, then captured
function branch(c: boolean) {
  let v = "init";
  if (c) v = "set";
  return () => v;
}
console.log(branch(true)(), branch(false)());

// written by another closure: stays shared
function shared() {
  let n = 0;
  const inc = () => { n++; };
  const get = () => n;
  inc(); inc();
  return get();
}
console.log(shared());

// a var reassigned after the closure is made
function reassigned() {
  var r = 1;
  const f = () => r;
  r = 2;
  return f();
}
console.log(reassigned());

// nested closures re-capturing a value
function nested(a: string) {
  const b = a + "!";
  return () => () => () => a + b;
}
console.log(nested("hi")()()());

// inside try / catch / finally
function tried(k: number) {
  const base = k * 2;
  try {
    const add = (x: number) => base + x;
    if (k > 1) throw new Error("e" + add(1));
    return add(0);
  } catch (e) {
    const m = (e as Error).message;
    return (() => m + base)();
  } finally {
    const fin = () => base;
    void fin();
  }
}
console.log(tried(1), tried(3));

// generators and async functions capturing values
function* gen(limit: number) {
  const step = 3;
  for (let i = 0; i < limit; i++) yield (() => i * step)();
}
console.log([...gen(4)]);
async function later(v: string) {
  const w = v.toUpperCase();
  await null;
  return [1, 2].map((i) => w + i);
}
later("ab").then((r) => console.log(r));

// a class whose constructor and methods capture
function makeClass(tag: string) {
  const prefix = "<" + tag + ">";
  return class {
    v: string;
    constructor(x: string) { this.v = prefix + x; }
    show() { return prefix + this.v; }
  };
}
const K = makeClass("t");
console.log(new K("y").show());

// per-iteration bindings captured by value, many closures under collection
function many() {
  const out: (() => number)[] = [];
  for (let i = 0; i < 5000; i++) {
    const sq = i * i;
    out.push(() => sq + i);
  }
  let s = 0;
  for (const f of out) s += f();
  return s;
}
console.log(many());

// a parameter captured (a cell made from the parameter) and one reassigned before capture
function params(p: number, q: number) {
  q = q + 1;
  const f = () => p + q;
  return f();
}
console.log(params(1, 2));
