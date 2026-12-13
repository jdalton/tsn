// Closures made where only one side of a branch reads them (src/lir_sink.rs, REPORT-v2mega round 4): the callback of
// an inlined `map` / `filter` behind its guard, with the guard failing too (a map replaced on the array / on
// Array.prototype), closures that capture variables changed between their creation and their call, identity of the function
// objects (one per evaluation), closures in loops, in generators and async functions, under try / catch.
export {};
class Node2 {
  parts: any[];
  type: string | null;
  #cache: string | undefined;
  constructor(type: string | null, parts: any[]) { this.type = type; this.parts = parts; }
  toString(): string {
    if (this.#cache !== undefined) return this.#cache;
    if (!this.type) return (this.#cache = this.parts.map((p) => String(p)).join(""));
    return (this.#cache = this.type + "(" + this.parts.map((p) => String(p)).join("|") + ")");
  }
}
let s = "";
for (let i = 0; i < 300; i++) {
  const n = new Node2(i % 3 === 0 ? null : "@", ["a" + i, i, new Node2(null, ["x", i % 7])]);
  if (i % 50 === 0) s += n.toString() + n.toString() + ";";
}
console.log(s);
// the guard fails: an array whose map is its own
const odd: any = [1, 2, 3];
odd.map = function (f: (x: any) => any) { return ["own", typeof f, f(10)]; };
const fns: any[] = [];
function mapOf(a: any[], k: number): any {
  let base = k;
  const r = a.map((x: any) => { fns.push(base); return x + base; });
  base += 100;
  return r;
}
console.log(JSON.stringify(mapOf([1, 2], 5)), JSON.stringify(mapOf(odd, 7)), fns.join(","));
// one function object per evaluation, read only in one branch
const made: any[] = [];
function pick(flag: boolean, v: number): any {
  let count = v;
  const f = () => ++count;
  if (flag) { made.push(f); return f; }
  return count;
}
for (let i = 0; i < 6; i++) pick(i % 2 === 0, i);
console.log(made.length, made[0] === made[1], made.map((f) => f()).join(","), made.map((f) => f()).join(","));
// captured variable changed after the closure is made, before the side that calls it
function later(flag: boolean): string {
  let x = "before";
  const g = () => x;
  x = "after";
  if (flag) return g();
  return "none";
}
console.log(later(true), later(false));
// in a loop, a filter whose callback is only needed by the generic path
const arrs: any[] = [[1, 2, 3, 4], { length: 2, 0: 5, 1: 6, filter(cb: any) { return [cb(5), cb(6)]; } }];
let fl = "";
for (let r = 0; r < 3; r++) for (const a of arrs) { const lim = r + 2; fl += JSON.stringify((a as any).filter((x: number) => x > lim)) + " "; }
console.log(fl);
// generators and async functions
function* gen(flag: boolean) {
  let k = 1;
  const h = () => k * 2;
  if (flag) { yield h(); k = 5; yield h(); } else yield 0;
}
console.log([...gen(true)].join(","), [...gen(false)].join(","));
async function af(flag: boolean): Promise<string> {
  let k = "a";
  const h = () => k;
  if (flag) { await null; k = "b"; return h(); }
  return "n";
}
af(true).then((v) => af(false).then((w) => console.log("async", v, w)));
// try / catch: the closure is read only in the handler
function tc(n: number): string {
  const report = (e: unknown) => "caught " + (e as Error).message + " " + n;
  try {
    if (n > 1) throw new Error("big");
    return "ok " + n;
  } catch (e) {
    return report(e);
  }
}
console.log(tc(1), tc(2));
// object and array literals read on one side only (TSN_V2_SINK=2): values captured when the literal is made, identity per
// evaluation, a literal stored into another one, `__proto__` in a literal
const kept: any[] = [];
function lit(flag: boolean, v: number): any {
  let w = v;
  const o = { a: w, b: [w, w + 1], c: { d: "x" + w } };
  const arr = [w * 2, o.c];
  w = -1;
  if (flag) { kept.push(o, arr); return o.b.length + arr.length; }
  return w;
}
for (let i = 0; i < 5; i++) lit(i % 2 === 1, i);
console.log(JSON.stringify(kept), kept[0] === kept[2], kept[1][1] === kept[0].c);
function protoLit(flag: boolean): string {
  const base = { hi: "base" };
  const o = { __proto__: base, own: 1 } as any;
  if (flag) return o.hi + Object.keys(o).join("") + (Object.getPrototypeOf(o) === base);
  return "-";
}
console.log(protoLit(true), protoLit(false));
