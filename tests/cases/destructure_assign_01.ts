// Destructuring assignment: swapping, extracting fields from an object returned by a function, writing into array/typed-array elements, nested patterns, skipping positions
function add64(ah: number, al: number, bh: number, bl: number): { h: number; l: number } {
  const l = (al >>> 0) + (bl >>> 0);
  return { h: (ah + bh + ((l / 2 ** 32) | 0)) | 0, l: l | 0 };
}
let a = 1, b = 2;
[a, b] = [b, a];
console.log(a, b);
let Eh = 0, El = 0;
({ h: Eh, l: El } = add64(1, 0xffffffff, 2, 1));
console.log(Eh, El);
const H = new Uint32Array(3), L = new Uint32Array(3);
for (let i = 0; i < 3; i++) {
  const h = i * 7, l = i * 13;
  [H[i], L[i]] = [h, l];
}
console.log(Array.from(H).join(","), Array.from(L).join(","));
const xs: number[] = [0, 0, 0];
let k = 0;
[xs[k], xs[k + 1]] = [5, 6];
console.log(xs.join(","));
let p = "", q = "";
[, p, q] = ["skip", "x", "y"];
console.log(p, q);
let m = 0, n = 0;
({ m, n } = { m: 3, n: 4 });
console.log(m, n);
let s1 = 0, s2 = 0;
const nested: number[][] = [[1], [9, 8]];
[[s1], [, s2]] = nested;
console.log(s1, s2);
// Swap objects, then return one of them from a function
class Box { v: number; constructor(v: number) { this.v = v; } }
function swapAndPick(): Box {
  let x = new Box(1), y = new Box(2);
  [x, y] = [y, x];
  return x;
}
console.log(swapAndPick().v);
const rec: Record<string, number> = {};
[rec["a"], rec["b"]] = [10, 20];
console.log(JSON.stringify(rec));
const r = ([a, b] = [7, 8]);
console.log(r.length, a, b);
