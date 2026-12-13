export {};
// Captured variables that keep their value; the ones that only look like it
const log: any[] = [];
function keep(p: any, n: number): number {
  const k = p.k, f = (x: number) => x * k + p.o;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(i) + k;
  return s;
}
console.log(keep({ k: 3, o: 1 }, 10), keep({ k: -0.5, o: 2 }, 3));
// read before it is set: from a function declared above
function early(): any[] {
  const out: any[] = [];
  const get = () => v;
  out.push(typeof get);
  let v: any = 1;
  out.push(get());
  v = 2;
  out.push(get(), v);
  return out;
}
console.log(early().join());
// a parameter assigned in the closure, in a nested closure, in a default, through arguments of a loop
function nested(p: any): any[] { const g = () => () => { p = p + 1; }; const r = [p]; g()(); r.push(p); g()(); r.push(p); return r; }
console.log(nested(5).join());
function inDefault(a: any, b = () => { a = 9; }): any { b(); return a; }
console.log(inDefault(1), inDefault(1, () => {}));
function perTurn(n: number): string { const fs: (() => number)[] = []; for (let i = 0; i < n; i++) { const c = i * i; fs.push(() => c + i); if (c > 3) log.push(c); } return fs.map((f) => f()).join(); }
console.log(perTurn(5), log.join());
function oneOfTwo(x: any): any { let v: any; if (x) v = "a"; else v = "b"; const f = () => v; return f() + v; }
console.log(oneOfTwo(1), oneOfTwo(0));
function condStore(x: any): any { let v: any = "init"; const f = () => v; if (x) v = "set"; return [f(), v].join("/"); }
console.log(condStore(1), condStore(0));
function inTry(x: any): any { let v: any; const f = () => v; try { if (x) throw new Error("t"); v = "done"; } catch (e) { return ["caught", f(), v].join("/"); } return [f(), v].join("/"); }
console.log(inTry(1), inTry(0));
function* gen(p: any): any { const q = p * 2; const f = () => q + p; yield f(); p = 10; yield f() + q; }
console.log([...gen(3)].join());
async function asy(p: any): Promise<any> { const q = p + 1; const f = () => q; await null; return f() + q + p; }
asy(4).then((x) => console.log("async", x));
class C { m: any; constructor(p: any) { const self = this; this.m = () => [self === this, p]; p = p + "!"; } }
console.log(new C("c").m().join());
function loopCell(n: number): string { let r = ""; let i = 0; while (i < n) { let x = i; const f = () => x; if (i % 2) x = x * 10; r += f() + "," + x + ";"; i++; } return r; }
console.log(loopCell(5));
function rec(n: any): any { const me = (k: any): any => (k <= 0 ? n : me(k - 1) + 1); return me(n); }
console.log(rec(4));
// a == b in a loop: every kind of value
const vs: any[] = [0, -0, NaN, 1, "1", "", "a", null, undefined, true, false, 1n, Symbol.iterator, { valueOf() { log.push("v"); return 1; } }, [], [1], () => 1];
function eqs(xs: any): string { let r = ""; for (let i = 0; i < xs.length; i++) { for (let j = 0; j < xs.length; j++) r += (xs[i] == xs[j] ? 1 : 0) + (xs[i] != xs[j] ? 0 : 1); r += "\n"; } return r; }
console.log(eqs(vs), log.length);
const thrower: any[] = [1, { valueOf() { throw new RangeError("conv"); } }];
try { eqs(thrower); } catch (e: any) { console.log(e.name, e.message); }
