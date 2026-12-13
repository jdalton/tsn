// a[a.length] = v and reads of holes / past the end at sites whose receiver is a proven array (docs/REPORT-v2slow.md §4):
// every elements kind, the transitions between them, buffers that grow, frozen arrays, prototypes with index keys.
export {};
function show(...a: unknown[]) { console.log(a.map(x => typeof x == "object" && x !== null ? JSON.stringify(x) : String(x)).join(" ")); }
function fillInts(n: number): number[] { const r: number[] = []; for (let i = 0; i < n; i++) r[i] = i * 3 - 5; return r; }
function fillDoubles(n: number): number[] { const r: number[] = []; for (let i = 0; i < n; i++) r[i] = i / 4; return r; }
function fillMixed(n: number): number[] { const r: number[] = []; for (let i = 0; i < n; i++) r[i] = i % 5 == 4 ? i + 0.5 : i % 7 == 6 ? -0 : i * 1000003; return r; }
function fillStr(n: number): string[] { const r: string[] = []; for (let i = 0; i < n; i++) r[i] = "s" + i; return r; }
function fillObj(n: number): { i: number }[] { const r: { i: number }[] = []; for (let i = 0; i < n; i++) r[i] = { i }; return r; }
function fillAny(n: number): unknown[] { const r: unknown[] = []; for (let i = 0; i < n; i++) r[i] = i % 4 == 0 ? i : i % 4 == 1 ? "x" + i : i % 4 == 2 ? (i % 8 == 2 ? null : undefined) : i % 8 == 3 ? true : [i]; return r; }
function sum(a: number[]): number { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
for (const n of [0, 1, 3, 4, 5, 17, 300]) {
  const a = fillInts(n), b = fillDoubles(n), c = fillMixed(n), d = fillStr(n), e = fillObj(n), f = fillAny(n);
  show(n, a.length, sum(a), sum(b), sum(c), d.length, d.join("").length, e.length, e.reduce((s, x) => s + x.i, 0), JSON.stringify(f).length, Object.is(c[6], -0));
}
show(fillInts(6), fillDoubles(5), fillMixed(8), fillAny(9));
// the limits of an int32 element, NaN, infinities
function edge(): number[] { const r: number[] = []; const vs = [2147483647, -2147483648, 2147483648, -2147483649, 0, -0, NaN, Infinity, -Infinity, 1e300, 5e-324, 4294967295, 1, -1];
  for (let i = 0; i < vs.length; i++) r[i] = vs[i]; return r; }
show(edge().map(x => Object.is(x, -0) ? "-0" : String(x)).join(","));
// by a counter that is not the loop's, by length, two arrays at once, an accumulator kept in a register across the stores
function evens(a: number[]): number[] { const r: number[] = []; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] % 2 == 0) r[n++] = a[i]; return r; }
function byLen(a: number[]): number[] { const r: number[] = []; for (let i = 0; i < a.length; i++) r[r.length] = a[i] * 2; return r; }
function two(n: number): [number[], string[], number] { const p: number[] = [], q: string[] = []; let acc = 0.5; for (let i = 0; i < n; i++) { acc = acc * 1.0001 + i; p[i] = acc; q[i] = String(i); acc += p[i] - q[i].length; } return [p, q, acc]; }
show(evens(fillInts(40)), byLen(fillInts(7)), two(6), two(200)[2]);
// stores that are not appends: past the end (holes), below the length, a frozen / non-extensible array, an index that is no index
function sparse(): unknown[] { const r: number[] = []; r[0] = 1; r[3] = 4; r[2] = 3; r[7] = 8; return [r, r.length, 1 in r, Object.keys(r)]; }
show(sparse());
function frozen(a: number[]): string { try { for (let i = 0; i < 3; i++) a[a.length] = i; return "stored " + a.length; } catch (e) { return (e as Error).constructor.name + " " + a.length; } }
show(frozen([1]), frozen(Object.freeze([1]) as number[]), frozen(Object.preventExtensions([1, 2])), frozen(Object.seal([1, 2, 3])));
function odd(a: number[], k: number): number[] { a[k] = 9; return a; }
show(odd([1, 2], 2), odd([1, 2], 5), odd([1, 2], 1.5), Object.keys(odd([1, 2], -1)), odd([1, 2], NaN).length);
// holes and indices past the end read at proven arrays, of every kind
function holes(n: number): string { const a: number[] = new Array(n); let u = 0, s = 0; for (let i = 0; i < n + 3; i++) { const x = a[i]; if (x === undefined) u++; else s += x; }
  a[1] = 5; a[n - 1] = 7.5; for (let i = 0; i < n + 3; i++) { const x = a[i]; if (x === undefined) u++; else s += x; } return u + ":" + s; }
function past(a: number[], b: string[], c: unknown[]): string { let r = ""; for (let i = -1; i < 6; i++) r += (a[i] === undefined ? "u" : a[i]) + "," + (b[i] === undefined ? "u" : b[i]) + "," + (c[i] === undefined ? "u" : typeof c[i]) + ";"; return r; }
show(holes(1), holes(8), holes(1000), past([1, 2], ["a"], [{}, , 3]), past([1.5, , 2.5] as number[], [], [null]));
function lastOf(a: number[]): number | undefined { return a[a.length]; }
function drain(a: number[]): number { let i = 0, s = 0, x: number | undefined; while ((x = a[i++]) !== undefined) s += x; return s; }
show(lastOf([1, 2]), drain(fillInts(50)), drain([]), drain(fillDoubles(9)));
// a prototype that answers an index: holes and indices past the end see it, then no more
function readAll(a: number[]): string { let r = ""; for (let i = 0; i < 5; i++) r += String(a[i]) + " "; return r; }
const h = [1, , 3] as number[];
show(readAll(h)); (Array.prototype as any)[1] = "ap"; (Object.prototype as any)[4] = "op"; show(readAll(h), readAll([]));
delete (Array.prototype as any)[1]; delete (Object.prototype as any)[4]; show(readAll(h));
class Sub extends Array<number> {} const sb = new Sub(); for (let i = 0; i < 5; i++) sb[i] = i; (Sub.prototype as any)[7] = "sp"; show(sb.length, sb[4], sb[5], sb[7], sb instanceof Sub);
// growth: the buffer is reallocated many times; a collection in between
function big(n: number): number { const r: number[] = []; const keep: number[][] = []; for (let i = 0; i < n; i++) { r[i] = i; if (i % 1000 == 0) keep[keep.length] = [i, i + 1]; } let s = 0; for (let i = 0; i < n; i += 997) s += r[i]; return s + keep.length + r.length; }
show(big(10), big(100000));
