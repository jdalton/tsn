// `new Array(...)` with the built-in Array is an array site of its own in the solve: one number argument is a length (the
// elements are holes, read as undefined), any other arguments are the elements; reads and writes of it take the array
// paths. A local binding named Array, a length that is not an integer and holes past the end keep their meaning.
export {};
function consolidate(xs: number[], n: number): number {
  const A = new Array(n);
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    let d = xs[i] % n;
    while (A[d]) { s += A[d]; A[d] = null; d = (d + 1) % n; }
    A[d] = xs[i] + 1;
  }
  for (let i = 0; i < n; i++) if (A[i]) s += A[i] * (i + 1);
  return s + A.length + (A[n + 3] === undefined ? 1 : 0);
}
const xs: number[] = [];
for (let i = 0; i < 300; i++) xs.push((i * 7919) % 101);
console.log("consolidate", consolidate(xs, 40), consolidate(xs, 7));
// elements given
const b = new Array(3, 4, 5);
const c = new Array("x");
const d: any[] = new Array(2.5 > 1 ? "two" : 2);
console.log(b.length, b[0] + b[2], c.length, c[0], d.length, d[0]);
// holes: `in`, forEach skips them, join shows them empty
const h = new Array(4);
h[1] = "a";
console.log(0 in h, 1 in h, h.join("-"), h.map((x) => x + "!").length);
let seen = 0;
h.forEach(() => seen++);
console.log("seen", seen);
// a length that is not a valid array length
try { new Array(-1); } catch (e) { console.log("neg", (e as Error).constructor.name); }
try { const n: number = 1.5; new Array(n); } catch (e) { console.log("frac", (e as Error).constructor.name); }
// an inherited index property shows through a hole
(Array.prototype as any)[2] = "proto";
const p = new Array(3);
console.log("proto", p[2], p[1]);
delete (Array.prototype as any)[2];
// objects stored in it, read back after other code ran
function mk(n: number) { const a = new Array(n); for (let i = 0; i < n; i += 2) a[i] = { v: i }; return a; }
const m = mk(10);
let t = 0;
for (let i = 0; i < m.length; i++) t += m[i] ? m[i].v : -1;
console.log("objs", t);
// a local binding named Array is not the built-in
function local() {
  const Array = function (this: any, n: number) { this.n = n; } as any;
  const x = new Array(5);
  return x.n + (x.length === undefined ? 1 : 0);
}
console.log("local", local());
