export {};
// Fast loops (src/emit_c_fast.rs): every way out of the fast copy — index past the end, holes, elements that are not
// numbers, arrays growing in the loop, other shapes, stores through an alias, a limit reached in the middle.
function sum(a: number[], n: number): number { let s = 0; for (let i = 0; i < n; i++) s += a[i]; return s; }
const a1: number[] = []; for (let i = 0; i < 10; i++) a1.push(i * 1.5);
console.log(sum(a1, 10), sum(a1, 0), sum(a1, 12), sum(a1, 5));   // past the end: NaN
const holes = [1, 2, 3, 4]; delete (holes as any)[2];
console.log(sum(holes, 4));
(holes as any)[2] = 7; console.log(sum(holes, 4));
const mixed = [1, 2, 3] as any[]; mixed[1] = "x"; console.log(sum(mixed, 3));
mixed[1] = 5; console.log(sum(mixed, 3));
const bools = [1, 2, 3] as any[]; bools[0] = true; console.log(sum(bools, 3));
const filled = new Array(20).fill(0); for (let i = 0; i < 20; i++) filled[i] = i;
let t = 0; for (let k = 0; k < 30; k++) t += sum(filled, 20); console.log(t);
// negative start, offsets, descending
function win(a: number[], from: number, to: number): number { let s = 0; for (let i = from; i < to; i++) s += a[i - 1] + a[i + 1]; return s; }
console.log(win(a1, 1, 9), win(a1, 0, 3), win(a1, 5, 20), win(a1, -2, 2));
function down(a: number[]): number { let s = 0; for (let i = a.length - 1; i >= 0; i--) s = s * 2 + a[i]; return s; }
console.log(down(a1), down([]));
// growing in the loop: the appended elements are visited
const g = [1]; for (let i = 0; i < g.length && i < 50; i++) { if (g.length < 40) g.push(g[i] + 1); } console.log(g.length, sum(g, g.length));
// aliasing: the array written is the one read
function fib(a: number[]): void { for (let i = 2; i < a.length; i++) a[i] = a[i - 1] + a[i - 2]; }
const fa = [1, 1, 0, 0, 0, 0, 0, 0]; fib(fa); console.log(fa.join());
function copyTo(x: any[], y: any[], n: number): void { for (let i = 0; i < n; i++) x[i] = y[i]; }
const c1: any[] = [0, 0, 0]; copyTo(c1, ["a", { v: 1 }, null], 3); console.log(JSON.stringify(c1));
const c2: any[] = [0, 0]; copyTo(c2, [1, 2, 3, 4, 5], 5); console.log(c2.join(), c2.length);
const fz = Object.freeze([1, 2, 3]) as any[];
try { copyTo(fz, [9, 9, 9], 3); } catch (e) { console.log((e as Error).name); } console.log(fz.join());
// a store that makes the array something else while its numbers are being read through another name
function poison(x: any[], y: any[]): string { let s: any = 0; for (let i = 0; i < x.length; i++) { s += x[i]; y[x.length - 1 - i] = i % 2 ? "s" : i; } return String(s); }
const pz: any[] = [1, 2, 3, 4, 5, 6]; console.log(poison(pz, pz));
// shapes
interface P { x: number; y: number }
function pts(ps: P[]): number { let s = 0; for (let i = 0; i < ps.length; i++) { const p = ps[i]; s += p.x * 2 + p.y; p.x = p.x + 1; } return s; }
const ps: P[] = []; for (let i = 0; i < 6; i++) ps.push({ x: i, y: 2 * i });
console.log(pts(ps)); ps[3] = { y: 1, x: 100 }; console.log(pts(ps)); (ps[2] as any).z = 1; console.log(pts(ps));
try { ps.length = 8; pts(ps); } catch (e) { console.log((e as Error).message); } console.log(ps[5].x);
// getters, strings, typed arrays, array-likes through the generic operations
function any1(o: any, n: number): string { let r = ""; let s = 0; for (let i = 0; i < n; i++) { const v = o[i]; if (typeof v === "number") s += v; else r += String(v); } return r + s; }
console.log(any1([1, 2, 3], 4), any1("abc", 4), any1(new Uint8Array([7, 8]), 3), any1({ 0: 5, 1: "q" }, 3));
function obj(o: any, n: number): number { let s = 0; for (let i = 0; i < n; i++) { s += o.v; o.v = o.v + 1; } return s; }
let gets = 0; console.log(obj({ v: 1 }, 5), obj({ a: 1, v: 2 }, 5), obj({ get v() { return ++gets; }, set v(x) { gets += x * 10; } }, 3), gets);
try { obj(null, 1); } catch (e) { console.log((e as Error).message); }
// generic arithmetic with other kinds
function acc(xs: any[], z: any): any { for (let i = 0; i < xs.length; i++) z = z + xs[i]; return z; }
console.log(acc([1, 2, 3], 0), acc([1, "b", 3], 0), acc([1n, 2n], 0n), acc([{ valueOf: () => 4 }, 1], 0), acc([], 5));
function ops(xs: any[]): string { let z: any = 100; for (let i = 0; i < xs.length; i++) { z = z - xs[i]; z = z * 3; z = z % 1000; z = z | 1; } return String(z); }
console.log(ops([1, 2, 3]), ops(["4", true, null]), ops([undefined, 2]), ops([{ valueOf() { return 6; } }]));
try { ops([1n]); } catch (e) { console.log(String(e)); }
for (const f of [() => +(Symbol() as any), () => (3 as any) * (2n as any), () => Number.isNaN(5 - (Symbol() as any))]) try { f(); } catch (e) { console.log(String(e)); }
try { console.log(+(1n as any)); } catch (e) { console.log(String(e)); }
// char codes
function codes(s: string): number { let h = 0; for (let i = 0; i < s.length + 1; i++) { const c = s.charCodeAt(i); if (c === c) h = (h * 31 + c) % 1000003; else h += 0.5; } return h; }
console.log(codes("hello"), codes("héllo"), codes("中文"), codes("ab".repeat(5) + "c"), codes(""));
// closures in an array, an index out of range
const fs: ((x: number) => number)[] = []; for (let i = 0; i < 4; i++) fs.push((x) => x + i);
let fsum = 0; for (let i = 0; i < 20; i++) fsum += fs[i % 4](i); console.log(fsum);
try { for (let i = 0; i < 6; i++) fsum += fs[i](1); } catch (e) { console.log((e as Error).name, fsum); }
// -0, NaN, large numbers through number arrays
const nz = [0, -0, NaN, 2 ** 53, Infinity, -1]; const out: number[] = []; for (let i = 0; i < nz.length; i++) out.push(0); for (let i = 0; i < nz.length; i++) out[i] = nz[i] * -1;
console.log(out.map((x) => Object.is(x, -0) ? "-0" : String(x)).join());
// break / continue / nested
let found = -1; for (let i = 0; i < a1.length; i++) { if (a1[i] < 3) continue; if (a1[i] > 6) { found = i; break; } } console.log(found);
const m: number[][] = []; for (let i = 0; i < 5; i++) { const r: number[] = []; for (let j = 0; j < 5 + (i % 2); j++) r.push(i * j); m.push(r); }
let ms = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) ms += m[i][j] * m[j][i]; console.log(ms);
try { let z = 0; for (let i = 0; i < 6; i++) z += m[i][0]; } catch (e) { console.log((e as Error).message); }
