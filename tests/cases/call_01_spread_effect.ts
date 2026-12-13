// A spread argument with side effects landing on a fixed parameter: every call path must compile, and it is evaluated only once
// (Previously only a direct method call would hoist it into a temporary, and other paths reported "spread argument has side effects").
let cnt = 0;
function mk(): [number, number] { cnt++; return [cnt, cnt * 2]; }
function add(a: number, b: number): number { return a + b; }
const lam = (a: number, b: number) => a - b;
class C {
  k = 2;
  m(a: number, b: number): number { return a * b * this.k; }
  static s(a: number, b: number): number { return a + b + 100; }
}
class D extends C { m(a: number, b: number): number { return a * b * 10; } }
interface I { m(a: number, b: number): number }
class P { x: number; constructor(a: number, b: number) { this.x = a * 100 + b; } }
function gen<T>(a: T, b: T): T[] { return [b, a]; }
const c = new C(); const i: I = c; const d: C = new D();
const fv: (a: number, b: number) => number = cnt > 100 ? add : lam;
const o = { f: (a: number, b: number) => a + b + 1000 };
function inner(): number { const loc = (a: number, b: number) => a + b + cnt; return loc(...mk()); }
console.log(add(...mk()));    // Top-level function
console.log(lam(...mk()));    // A const arrow function at module top level
console.log(c.m(...mk()));    // Direct method call
console.log(d.m(...mk()));    // Method table
console.log(C.s(...mk()));    // Static method
console.log(i.m(...mk()));    // Interface dispatch
console.log(fv(...mk()));     // Function value
console.log(o.f(...mk()));    // Function in a field
console.log(new P(...mk()).x); // Constructor
console.log(gen(...mk()).join(",")); // Instance of a generic function
console.log(inner());         // A const arrow function inside a function
console.log(cnt);
