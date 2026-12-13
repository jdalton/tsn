// Bug (bug1 report 2.1): when assigning a newly created array/object/class instance to a captured variable in a closure, or to a module-level variable in a function, the new value is placed in the current function's region and returned to the pool as soon as the function returns.
function run(): number {
  let xs: number[] = [1];
  const set = (): void => {
    xs = [9];
  };
  set();
  return xs.length * 100 + xs[0];
}
console.log(run());
interface P1 { v: number }
function run2(): number {
  let p: P1 = { v: 1 };
  const set = (): void => {
    p = { v: 9 };
  };
  set();
  p.v += 1;
  return p.v;
}
console.log(run2());
function run3(): number {
  let xs: number[] = [1];
  const set = (): void => {
    const tmp = [9, 8];
    xs = tmp;
  };
  set();
  return xs.length * 100 + xs[0];
}
console.log(run3());
function run4(): number {
  let xs: number[] = [1];
  for (let i = 0; i < 3; i++) {
    xs = [i, i];
  }
  return xs.length * 100 + xs[0];
}
console.log(run4());
function run5(): string {
  let xs: string[] = ["a"];
  let m = new Map<string, number>();
  const set = (): void => {
    xs = "x,y,z".split(",");
    m = new Map<string, number>();
    m.set("k", 2);
  };
  set();
  return xs.join("|") + m.size;
}
console.log(run5());
let g0: number[] = [];
function a2f(): void { g0 = [1, 2, 3]; }
function a2h(): void { a2f(); const junk = [7, 7, 7, 7]; console.log(junk.length); }
a2h();
function a2k(): void { const junk = [8, 8, 8, 8, 8, 8, 8, 8]; console.log(junk.length); }
a2k();
console.log(g0.join(","));
interface Box { v: number }
let gb: Box = { v: 0 };
function f2(): void { const set = (): void => { gb = { v: 5 }; }; set(); }
function h2(): void { f2(); }
h2();
a2k();
gb.v += 1;
console.log(gb.v);
const acc: number[][] = [];
function f3(): void { acc.push([1, 2]); }
function h3(): void { f3(); }
h3();
a2k();
console.log(acc[0].join(","));
class Pt { x: number; tags: string[]; constructor(x: number) { this.x = x; this.tags = ["t" + x]; } }
interface Rec { v: number; items: number[] }
function churn(): number { const junk: number[] = []; for (let i = 0; i < 64; i++) junk.push(i * 3); const o = { a: 1, b: [junk.length] }; o.a += 1; return junk.length + o.a; }

function t1(): string {
  let xs: number[] = [1];
  let r: Rec = { v: 0, items: [] };
  let p = new Pt(0);
  let last: string[] = [];
  const set = (n: number): void => {
    xs = xs.concat([n]);
    xs = xs.map((x) => x + 1);
    xs = xs.filter((x) => x > 1);
    xs = [...xs, n];
    xs = xs.slice(0);
    r = { v: n, items: [n, n] };
    r = { ...r, v: n + 1 };
    p = new Pt(n);
    last = ("a-b-" + n).split("-");
  };
  set(5);
  churn();
  set(6);
  churn();
  r.v += 1;
  return xs.join(",") + "|" + r.v + ":" + r.items.join(",") + "|" + p.x + p.tags.join("") + "|" + last.join("/");
}
console.log(t1());

function t2(): string {
  let cur: number[] = [];
  const out: string[] = [];
  function flush(): void { out.push(cur.join("+")); cur = []; }
  function add(n: number): void { cur.push(n); if (cur.length === 2) flush(); }
  for (let i = 0; i < 5; i++) { add(i); churn(); }
  flush();
  return out.join(" ");
}
console.log(t2());

function t3(): string {
  let best: number[] = [];
  [3, 1, 2].forEach((x) => { if (x > best.length) best = [x, x, x].slice(0, x); churn(); });
  let a: number[] = [1], b: number[] = [2];
  const swap = (): void => { const t = [a[0] + 10]; a = b; b = t; };
  swap(); churn();
  return best.join(",") + "|" + a.join(",") + "|" + b.join(",");
}
console.log(t3());

function t4(): string {
  let state: Rec = { v: 1, items: [1] };
  const mk = (): (() => void) => () => { state = { v: state.v * 2, items: [...state.items, state.v] }; };
  const step = mk();
  step(); churn(); step(); churn(); step();
  state.v += 0;
  return state.v + ":" + state.items.join(",");
}
console.log(t4());

let gArr: number[] = [];
let gRec: Rec = { v: 0, items: [] };
let gPt: Pt | null = null;
let gMap: Map<string, number[]> = new Map<string, number[]>();
function ptTags(): string { const p = gPt; return p === null ? "null" : p.tags.join(""); }
class Setter {
  n: number = 3;
  run(): void { gArr = [this.n, this.n + 1]; gRec = { v: this.n, items: [this.n] }; gPt = new Pt(this.n); gMap = new Map<string, number[]>([["k", [this.n]]]); }
}
function viaLocal(): void { const t = [7, 8, 9]; const r: Rec = { v: 7, items: t }; r.v += 1; gArr = t; gRec = r; }
function viaParam(a: number[]): void { gArr = a; }
function caller(): void { new Setter().run(); churn(); }
caller(); churn();
gRec.v += 1;
console.log(gArr.join(","), gRec.v, gRec.items.join(","), ptTags(), (gMap.get("k") ?? []).join(","));
function caller2(): void { viaLocal(); churn(); }
caller2(); churn();
console.log(gArr.join(","), gRec.v, gRec.items.join(","));
function caller3(): void { viaParam([4, 5, 6]); churn(); }
caller3(); churn();
console.log(gArr.join(","));
function mk(n: number): number[] { return [n, n + 1]; }
function caller4(): void { gArr = mk(1); gArr ??= mk(2); churn(); }
caller4(); churn();
console.log(gArr.join(","));
