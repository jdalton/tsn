// Array.from({ length: n }) and Array.from({ length: n }, (_, i) => …).
// Without a callback it creates n undefineds (not holes: reading gives undefined, joining gives an empty string).
// length is handled per ToLength: first truncated to an integer (NaN becomes 0), negatives become 0.

const a = Array.from({ length: 3 });
console.log(a.length, a[0] === undefined, a[2] === undefined, a[3] === undefined);
console.log(Array.from({ length: 0 }).length);
console.log(Array.from({ length: 2.9 }).length);
console.log(Array.from({ length: -1 }).length);
console.log(Array.from({ length: NaN }).length);
console.log(Array.from({ length: 3 }).join(","));
console.log(Array.from({ length: 3 }).join("-"));
console.log(Array.from({ length: 1 }).join(","));
console.log(Array.from({ length: 0 }).join(","));
// The elements can still be read (each is undefined), and the index is still computed on read.
let calls = 0;
const at = (i: number): number => {
  calls++;
  return i;
};
const b = Array.from({ length: 2 });
console.log(b[at(0)] === undefined, calls + b.length);

// With a callback: the first argument is always undefined, the second is the index.
const c = Array.from({ length: 4 }, (_, i) => i * i);
console.log(c.length, c[0], c[1], c[3]);
const d = Array.from({ length: 2 }, () => 7);
console.log(d.length, d[0], d[1]);
const e = Array.from({ length: 3 }, (v, i) => (v === undefined ? i : -1));
console.log(e.join(","));
// The length expression is evaluated only once.
let n = 0;
const grow = (): number => {
  n++;
  return 2;
};
const f = Array.from({ length: grow() }, (_, i) => i + 10);
console.log(f.length, n, f[0], f[1]);
// Same as a literal [undefined, undefined]: length, the values read, and join.
const holes: undefined[] = [undefined, undefined, undefined];
console.log(holes.length, holes[1] === undefined, holes.join(","), holes.join("/"));
// No for-of (an array of undefined elements cannot be iterated yet); here it is only read by index.
let seen = 0;
for (let i = 0; i < holes.length; i++) {
  if (holes[i] === undefined) seen++;
}
console.log(seen);
// The type checker gives Array.from({ length: n }) the type unknown[]: elements are stored as dynamic values,
// after that, .fill(…) and writing other kinds of values by index all match Node (no longer "can only hold undefined").
const g = Array.from({ length: 3 });
g.fill(7);
console.log(g.length, g[0] === 7, g[2] === 7);
const h = Array.from({ length: 2 });
h[0] = "x";
console.log(String(h[0]), h[1] === undefined, h.length);
const dyn = Array.from({ length: 2 });
console.log(String(dyn[0]), dyn[1] === undefined);
