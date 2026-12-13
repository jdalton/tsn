// bugs.md 12-04 (B): static calls on standard-library global constructors (`Array.from(xs)`, `Object.values(o)`) are
// built-in calls, not static methods looked up on a program class value.
const xs = [3, 1, 2];
const ys = Array.from(xs);
ys.push(9);
console.log(xs.join(","), ys.join(","), Array.from("abc").join("-"), Array.from({ length: 3 }, (_, i) => i * 2).join(","));
const o = { a: 1, b: 2, c: 3 };
console.log(Object.values(o).join(","), Object.keys(o).join(","), Object.entries(o).map(([k, v]) => k + v).join(";"));
console.log(Array.isArray(ys), Array.of(7, 8).length, Number.isInteger(4.0), Number.isInteger(4.5));
const s = new Set([1, 2, 2, 3]);
console.log(Array.from(s).join(","), Array.from(new Map([["k", 1]]).keys()).join(","));
console.log(Array.of("a", "b").join("+"), Array.of<number>().length, Array.of(1.5, -2)[1]);
