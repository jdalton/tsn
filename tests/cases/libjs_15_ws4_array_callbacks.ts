// WS4: the callback Array.prototype methods (map, filter, reduce, some, every, find, findIndex, forEach, sort): index and array
// arguments, callbacks that shrink the array while it is walked (more in libjs_16), truthiness of non-boolean results, reduce without an initial
// value, and sort's observable comparator call sequence (V8's TimSort: runs, binary insertion, merges with galloping), stability,
// NaN comparator results and undefined elements. The same output with and without TSN_TS_BUILTINS=1 (lib/js/array.ts).
const xs: number[] = [5, 3, 8, 1, 9, 2];
const ws: string[] = ["pear", "fig", "apple", "kiwi"];

console.log(xs.map((x) => x * 2).join(","), xs.map((x, i) => x + i).join(","), xs.map((x, i, a) => a.length - i + x).join(","), ws.map((w) => w.length).join(","));
console.log(ws.map((w, i) => i + ":" + w).join(" "), [].map((x: number) => x + 1).length, xs.map(String).join("|"));
console.log(xs.filter((x) => x > 3).join(","), xs.filter((x, i) => i % 2 === 0).join(","), ws.filter((w) => w.includes("i")).join(","), xs.filter((x) => x % 2).join(","));
console.log(xs.reduce((a, x) => a + x, 0), xs.reduce((a, x) => a + x), ws.reduce((a, w) => a + w.length, 0), ws.reduce((a, w) => a + "/" + w), xs.reduce((a, x, i) => a + x * i, 100));
console.log(xs.reduce((a: string[], x) => (x > 4 ? a.concat([String(x)]) : a), []).join(";"), [7].reduce((a, x) => a + x), ([] as number[]).reduce((a, x) => a + x, -1));
console.log(xs.some((x) => x > 8), xs.some((x) => x > 9), xs.every((x) => x > 0), xs.every((x) => x > 1), ([] as number[]).some((x) => true), ([] as number[]).every((x) => false));
console.log(xs.find((x) => x > 5), xs.find((x) => x > 50), ws.find((w) => w.startsWith("a")), xs.findIndex((x) => x === 9), xs.findIndex((x) => x === 90), ws.findIndex((w, i) => i > 1 && w.length === 4));
let acc = "";
xs.forEach((x, i) => {
  acc += i + "=" + x + " ";
});
console.log(acc);

// the array changes while it is walked
const g3 = [1, 2, 3, 4];
console.log(g3.filter((x, i, a) => { if (i === 0) a.length = 2; return true; }).join(","));
const g4 = [1, 2, 3, 4];
let seen = "";
g4.forEach((x, i, a) => { seen += x; if (i === 0) a.splice(1, 1); });
console.log(seen, g4.join(","));
const g6 = [1, 2, 3, 4];
console.log(g6.reduce((s, x, i, a) => { if (i === 1) a.pop(); return s + x; }, 0));

// sort: the comparator calls Node makes
function traced(a: number[]): string {
  let log = "";
  let n = 0;
  a.sort((x, y) => {
    n++;
    if (log.length < 200) log += x + "<" + y + " ";
    return x - y;
  });
  return n + " | " + a.join(",") + " | " + log;
}
console.log(traced([3, 1, 2]));
console.log(traced([5, 4, 3, 2, 1]));
console.log(traced([1, 2, 3, 4, 5, 6, 7, 8]));
console.log(traced([2, 9, 4, 7, 1, 8, 3, 6, 5, 0, 11, 10]));
let seed = 12345;
function rnd(): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed;
}
for (const size of [33, 64, 65, 200, 1000, 5000]) {
  const a: number[] = [];
  for (let i = 0; i < size; i++) a.push(rnd() % 1000);
  // partly sorted runs so merges gallop
  for (let i = 0; i + 50 < size; i += 97) {
    const run = a.slice(i, i + 50).sort((x, y) => x - y);
    for (let j = 0; j < 50; j++) a[i + j] = run[j];
  }
  let calls = 0;
  let sum = 0;
  a.sort((x, y) => {
    calls++;
    sum = (sum * 31 + x * 7 + y) % 1000000007;
    return x - y;
  });
  let ok = true;
  for (let i = 1; i < a.length; i++) if (a[i - 1] > a[i]) ok = false;
  console.log(size, calls, sum, ok, a[0], a[a.length - 1]);
}
// stability with objects
type R = { k: number; id: number };
const rs: R[] = [];
for (let i = 0; i < 100; i++) rs.push({ k: (i * 37) % 7, id: i });
rs.sort((p, q) => p.k - q.k);
console.log(rs.slice(0, 20).map((r) => r.k + ":" + r.id).join(" "));
// inconsistent comparators: NaN is +0, random answers follow V8's sequence
const n1 = [3, 1, 2, 5, 4];
n1.sort(() => NaN);
console.log(n1.join(","));
let flip = 0;
const n2 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
n2.sort(() => (flip++ % 3) - 1);
console.log(n2.join(","));
// default order: by String(x)
console.log([10, 9, 1, 100, -5, 2.5, 0].sort().join(","), ["b", "B", "a", "", "ä", "A"].sort().join(","), [3, 20, 100].sort().join(","));
const sr = ws.sort((a, b) => a.length - b.length);
console.log(sr === ws, ws.join(","), ([] as string[]).sort().length, [1].sort((a, b) => b - a).join(","));
