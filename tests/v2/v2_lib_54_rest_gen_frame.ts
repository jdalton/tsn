// A rest parameter only read (.length, [i]) lives on the C stack of the generic entry (src/lir.rs rest_local); generator
// and async frames hold their parameters in the frame (rt/tsn2_async.h tsn2_gframe_new)
function f(...a: number[]) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s + a.length; }
function g(x: string, ...r: any[]) { return x + r.length + String(r[0]) + String(r[9]); }
function keep(...r: any[]) { return r; }   // escapes: a heap array
function* gen(p: number, ...a: number[]) { for (let i = 0; i < a.length; i++) yield a[i] * p; yield p; }
function* deep(n: number, tag: string): Generator<string> { if (n > 0) { yield* deep(n - 1, tag + n); } yield tag; }
async function af(a: number, b: { v: number }, c: string) { await null; const x = a + b.v; await Promise.resolve(); return c + x; }
let t = 0;
const ff: any = f, gg: any = g, kk: any = keep;
const kept: any[] = [];
for (let i = 0; i < 3000; i++) {
  t += ff(1, 2, 3) + ff() + ff(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11) + ff(i, i, i, i, i, i, i, i);
  if (i % 1000 === 0) kept.push(kk(i, { i }, "s" + i));
  const junk = [i, { i }, String(i)];   // (allocation pressure: collections while the stack arrays are live)
  t += junk.length;
}
console.log(t, gg("a"), gg("b", 1, 2, 3, 4, 5, 6, 7, 8, 9, 10), JSON.stringify(kept));
console.log([...gen(2, 4, 5, 6)].join(","), [...deep(4, "x")].join(" "));
try { new (Event as any)(); } catch (e: any) { console.log(e.code); }
console.log(new Event(undefined as any).type, new CustomEvent("q", { detail: 3 }).detail, new CustomEvent("q").detail);
const ps: Promise<string>[] = [];
for (let i = 0; i < 2000; i++) ps.push(af(i, { v: i * 2 }, "k"));
Promise.all(ps).then((r) => console.log(r.length, r[0], r[1999]));
