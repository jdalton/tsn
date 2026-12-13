export {};
// Round 3 (w166): forEach / map / filter / reduce on proven arrays with a proven callback become loops calling the
// callback's direct entry (IPred::ArrIter). Same iteration as the runtime natives: live length, holes skipped, map keeps
// holes and the initial length, exceptions stop the loop.

const xs: number[] = [];
for (let i = 0; i < 10; i++) xs.push(i * 1.5);
let total = 0;
xs.forEach((x) => { total += x; });
console.log("forEach", total);
xs.forEach((x, i) => { if (i % 3 === 0) total -= x * i; });
console.log("forEach idx", total);
const doubled = xs.map((x) => x * 2);
console.log("map", doubled.join(","));
const labels = xs.map((x, i, arr) => i + ":" + (x / arr.length).toFixed(2));
console.log("map str", labels.join(" "));
const big = xs.filter((x) => x > 6);
console.log("filter", big.length, big.join(","));
const nonzero = [0, 1, NaN, 2, -0, 3].map((x) => x).filter((x) => x * 1);
console.log("filter num truthy", nonzero.join(","));
const sum = xs.reduce((a, x) => a + x, 0);
const cat = xs.reduce((a: string | number, x) => (typeof a === "number" && a > 10 ? "big" : (a as number) + x), 0);
console.log("reduce", sum, cat);
const idxsum = xs.reduce((a, _x, i) => a + i, 100);
console.log("reduce idx", idxsum);
// reduce without an initial value is the native's (the first element starts; TypeError on an empty array)
console.log("reduce noinit", xs.reduce((a, b) => a * b), [7].reduce((a, b) => a + b));
try { ([] as number[]).reduce((a, b) => a + b); } catch (e) { console.log("empty reduce", (e as Error).name); }

// holes and mutation during iteration
const holes: number[] = [1, 2, 3];
holes[6] = 7;
let seen = "";
holes.forEach((x, i) => { seen += i + "=" + x + " "; });
console.log("holes", seen, holes.map((x) => x + 1).length, JSON.stringify(holes.map((x) => x + 1)));
const grow: number[] = [1, 2, 3];
let visits = 0;
grow.forEach((x) => { visits++; if (grow.length < 6) grow.push(x * 10); });
console.log("grow", visits, grow.join(","));
const shrink: number[] = [1, 2, 3, 4, 5, 6];
const mapped = shrink.map((x) => { shrink.pop(); return x * 2; });
console.log("shrink", shrink.length, mapped.length, JSON.stringify(mapped));
const filt: number[] = [5, 6, 7, 8];
const kept = filt.filter((x, i) => { if (i === 0) filt.push(9); return x % 2 === 0; });
console.log("filter grow", kept.join(","), filt.length);

// exceptions stop the loop
const ys: number[] = [1, 2, 3, 4];
let ran = 0;
try {
  ys.forEach((y) => { ran++; if (y === 2) throw new Error("stop at " + y); });
} catch (e) {
  console.log("caught", (e as Error).message, ran);
}
try {
  ys.map((y) => { if (y > 2) throw new RangeError("map " + y); return y; });
} catch (e) {
  console.log("caught", (e as Error).name, (e as Error).message);
}
try {
  console.log(ys.reduce((a, y) => { if (y === 4) throw new TypeError("reduce"); return a + y; }, 0));
} catch (e) {
  console.log("caught", (e as Error).name, (e as Error).message);
}

// callbacks declaring more parameters than the native passes; objects as elements; a function declaration as callback
type P = { a: number; b: number };
const ps: P[] = [];
for (let i = 0; i < 5; i++) ps.push({ a: i, b: i * i });
function addB(acc: number, p: P, i: number, arr: P[], extra?: number): number {
  return acc + p.b + (extra === undefined ? 0 : 1000) + arr.length * 0 + i * 0;
}
console.log("objs", ps.reduce(addB, 0), ps.filter((p) => p.b > 3).map((p) => p.a).join(","));
let counter = 0;
const counts: number[] = [];
for (let d = 0; d < 4; d++) counts.push(0);
ps.forEach((p) => { counts[p.a % 4] = counts[p.a % 4] + p.b; counter++; });
console.log("counts", counts.join(","), counter);
