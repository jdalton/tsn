// arrays iterated in the frame (for-of, destructuring, for-in records live in the C frame: lir_iter.rs) and instanceof
const OUT: any[] = [];
function k1(i: number): number { let s = 0; for (const x of [i, i + 1, i + 2]) s += x; return s; }                   // S
function k2(i: number): number { const [a, b] = [i, 2 * i]; return a + b; }                                            // S
function k3(i: number): number { const [a, ...rest] = [i, 1, 2, 3]; return a + rest.length; }                         // S (rest: a new array)
function k4(i: number): number { const o = { a: i, b: 2 }; let s = 0; for (const k in o) s += k.length; return s + o.a; }   // S
function k5(i: number): number { const a = [i]; return (a instanceof Array ? 1 : 0) + (a instanceof Uint8Array ? 10 : 0); }   // S
function k6(i: number): number { const inner = { v: i }; for (const x of [inner]) { if (i % 100 === 0) OUT.push(x); } return inner.v; }   // arr S, inner H
let t = 0;
for (let i = 0; i < 2000; i++) t += k1(i) + k2(i) + k3(i) + k4(i) + k5(i) + k6(i);
console.log(t, OUT.length, OUT[3].v);
