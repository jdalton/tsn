// stack allocation (TSN_V2_OPT=stack, src/mir_escape.rs): literals that stay in their frame and ones that escape (returned,
// stored in a module variable, thrown, captured, in an array, loaded out of a container and kept, carried across iterations)
// stack allocation scenarios: each function's literal should (S) or should not (H) go on the stack
function len2(p: { x: number; y: number }): number { return p.x * p.x + p.y * p.y; }   // p: NONE
function id<T>(p: T): T { return p; }                                                   // p: RET
let G: any = null;
function keep(p: any): void { G = p; }                                                  // p: ESC
function a1(i: number): number { const o = { x: i, y: i + 1 }; return len2(o); }        // S
function a2(i: number): number { const o = { x: i, y: 2 }; return id(o).x; }            // S (RET, used locally)
function a3(i: number): any { const o = { x: i, y: 2 }; return id(o); }                 // H (returned)
function a4(i: number): number { const o = { x: i, y: 2 }; keep(o); return 0; }         // H
function a5(i: number): number { const inner = { v: i }; const o = { a: inner, b: 1 }; return o.a.v + o.b; }   // S S
function a6(i: number): any { const inner = { v: i }; const o = { a: inner }; return o.a; }   // inner H (loaded and returned), o S
function a7(i: number): number { const inner = { v: i }; const o = { a: inner }; keep(o.a); return 1; }   // inner H, o S
function a8(i: number): number { const inner = { v: i }; const o = { a: inner }; return len3(o); }  // inner H (container given to a call), o S?
function len3(o: any): number { G = o.a; return 1; }
function a9(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const o = { x: i, y: 1 }; s += len2(o); } return s; }  // S (loop, no phi)
function a10(n: number): number { let prev: any = null; let s = 0; for (let i = 0; i < n; i++) { const o = { x: i, y: 1 }; if (prev) s += prev.x; prev = o; } return s; }  // H (phi)
function a11(i: number): number { const o = { x: i, y: 1 }; try { if (i > 5) throw o; } catch (e: any) { return e.x; } return 0; }   // H (thrown)
function a12(i: number): number { const o: any = { x: i, y: 1 }; o.z = 3; o.w = 4; o.q = 5; return o.x + o.z + o.w + o.q; }   // S, grows (overflow on the heap)
function a13(i: number): number { const o = { x: i, y: 1 }; const f = () => o.x; return f(); }   // H (captured)
function a14(i: number): number { const o = { x: i }; const arr = [o]; return arr[0].x; }   // H (array)
function rec(o: { x: number }, n: number): number { return n === 0 ? o.x : rec(o, n - 1); }   // o: NONE (recursion)
function a15(i: number): number { const o = { x: i }; return rec(o, 3); }   // S
class C { v = 1; m(o: { x: number }): number { return o.x + this.v; } }
const c = new C();
function a16(i: number): number { const o = { x: i }; return c.m(o); }   // S if c.m is proven
function a17(i: number): string { const o = { x: i }; return JSON.stringify(o); }   // H (runtime)
function a18(i: number): number { const o = { x: i, y: 2 }; const q = i > 3 ? o : { x: 0, y: 0 }; return q.x + q.y; }   // S S
let t = 0;
for (let i = 0; i < 2000; i++) {
  t += a1(i) + a2(i) + a3(i).x + a4(i) + a5(i) + a6(i).v + a7(i) + a8(i) + a11(i) + a12(i) + a13(i) + a14(i) + a15(i) + a16(i) + a17(i).length + a18(i);
  if (i % 7 === 0) { G = { big: [i] }; }
}
console.log(t, a9(100), a10(100), G.v ?? G.big);
