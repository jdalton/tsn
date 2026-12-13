// array literals on the stack (TSN_V2_OPT=stack): fixed literals, [] then push (past the inline capacity: elements move
// to the heap), nested in literals, and ones that escape
const KEEP: number[][] = [];
function sum(a: number[]): number { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function g1(i: number): number { const a = [i, i + 1, i + 2]; return sum(a) + a.length; }            // S
function g2(n: number): number { const a: number[] = []; for (let i = 0; i < n; i++) a.push(i * 2); return sum(a); }   // S; grows when n > 8
function g3(i: number): number[] { return [i, i]; }                                                   // H
function g4(i: number): number { const a = [i]; if (i % 50 === 0) KEEP.push(a); return a[0]; }       // H
function g5(i: number): number { const o = { xs: [i, 2 * i], k: 1 }; return o.xs[1] + o.k; }         // S S
function g6(i: number): string { const a = ["a", String(i)]; return a.join("-"); }                    // H (join: unknown method)
function g7(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const p = [i, -i]; s += p[0] * p[1]; } return s; }   // S in a loop
function g8(i: number): number { const a: any[] = [1.5, i, "s", null]; a[1] = a[1] * 2; a.length = 2; return a[0] + a[1] + a.length; }
function g9(i: number): number { const a: number[] = []; for (let k = 0; k < 20; k++) a.push(k + i); const b = [a.length, a[19]]; return b[0] + b[1]; }
let t = 0;
for (let i = 0; i < 3000; i++) t += g1(i) + g2(i % 13) + g3(i)[1] + g4(i) + g5(i) + g6(i).length + g8(i) + g9(i);
console.log(t, g7(1000), KEEP.length, KEEP[3][0]);
