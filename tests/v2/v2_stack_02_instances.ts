// class instances on the stack (TSN_V2_OPT=stack): constructed, used, dropped in the frame; and ones that escape
class P { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } norm(): number { return Math.sqrt(this.x * this.x + this.y * this.y); } }
class Q { a = 1; b: number; constructor(b: number) { this.b = b; } sum(): number { return this.a + this.b; } }
class Leaky { v: number; constructor(v: number) { this.v = v; LAST = this; } }
let LAST: any = null;
const keep: P[] = [];
function dist(p: P, q: P): number { const dx = p.x - q.x, dy = p.y - q.y; return Math.sqrt(dx * dx + dy * dy); }
function f1(i: number): number { const a = new P(i, 2 * i), b = new P(i + 1, i); return dist(a, b) + a.norm(); }   // S S
function f2(i: number): P { return new P(i, i); }                     // H (returned)
function f3(i: number): number { const q = new Q(i); return q.sum(); } // S
function f4(i: number): number { const l = new Leaky(i); return l.v; } // H (constructor leaks this)
function f5(i: number): number { const p = new P(i, 1); if (i % 100 === 0) keep.push(p); return p.x; }  // H (pushed)
function f6(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const p = new P(i, i + 1); s += p.norm(); } return s; }  // S in a loop
function f7(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const q = new Q(i); (q as any).extra = i; s += q.sum() + (q as any).extra; } return s; }   // S, grows
let t = 0;
for (let i = 0; i < 3000; i++) t += f1(i) + f2(i).x + f3(i) + f4(i) + f5(i);
console.log(t.toFixed(3), f6(500).toFixed(3), f7(300), keep.length, LAST.v);
