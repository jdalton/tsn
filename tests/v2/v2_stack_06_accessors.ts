// stack candidates whose own class / iteration can expose them (TSN_V2_OPT=stack): an accessor or an iterator of the class
// runs with the instance as `this`; for-in over a literal / an array keeps it in a heap record
const SEEN: any[] = [];
class G { v: number; constructor(v: number) { this.v = v; } get me(): number { SEEN.push(this); return this.v; } }
class S { v: number; constructor(v: number) { this.v = v; } set w(x: number) { SEEN.push(this); this.v = x; } }
class It { n: number; constructor(n: number) { this.n = n; } *[Symbol.iterator]() { SEEN.push(this); for (let i = 0; i < this.n; i++) yield i; } }
class Pv { #x = 1; get #y() { SEEN.push(this); return this.#x; } read(): number { return this.#y; } }
function get(o: G): number { return o.me; }
function f1(i: number): number { const g = new G(i); return g.me; }
function f2(i: number): number { const g = new G(i); return get(g); }
function f3(i: number): number { const s = new S(i); s.w = i + 1; return s.v; }
function f4(i: number): number { let t = 0; for (const x of new It(i % 4)) t += x; return t; }
function f5(i: number): number { let t = 0; const o = { a: i, b: 2 }; for (const k in o) t += k.length; return t; }
function f6(i: number): number { let t = 0; const a = [i, 2, 3]; for (const k in a) t += Number(k); return t; }
function f7(i: number): number { return new Pv().read() + i; }
let t = 0;
for (let i = 0; i < 2000; i++) t += f1(i) + f2(i) + f3(i) + f4(i) + f5(i) + f6(i) + f7(i);
let u = 0;
for (const o of SEEN) u += o instanceof G ? o.v : o instanceof S ? o.v : o instanceof It ? o.n : 1;
console.log(t, SEEN.length, u);
