// Object.keys / values / entries / assign on an object with fixed fields (a struct):
// The fields are known at compile time, in declaration order from the type (integer-like names come first, as in JS).

type P = { a: number; b: string };
const p: P = { a: 1, b: "x" };
console.log(Object.keys(p).join(","));
console.log(Object.values(p).join(","));
console.log(Object.entries(p).length);
for (const [k, v] of Object.entries(p)) console.log(k, String(v));

// An object with only numeric fields.
type N = { x: number; y: number; z: number };
const n: N = { x: 1, y: 2, z: 3 };
console.log(Object.keys(n).join(","), Object.values(n).join(","));

// More than two fields, several types mixed together.
type M = { s: string; i: number; t: boolean; f: number };
const m: M = { s: "hi", i: 7, t: true, f: 1.5 };
console.log(Object.keys(m).join("|"));
console.log(Object.keys(m).length, Object.entries(m).length);
for (const [k, v] of Object.entries(m)) console.log(k, String(v));

// Empty object.
const e = {};
console.log(Object.keys(e).length, Object.values(e).length);

// Reading with a variable as the key (the struct's keys are still fixed).
console.log(Object.keys(p)[0], Object.keys(p)[1]);
console.log(Object.values(n)[2]);

// Object.assign: when the target is an empty literal, a new object is created with fields from the sources; later sources override earlier ones.
const q = Object.assign({}, p);
console.log(q.a, q.b);
console.log(Object.keys(q).join(","));
const r = Object.assign({}, n, { x: 10 });
console.log(r.x, r.y, r.z);
console.log(Object.keys(r).join(","));
// When the target is the same kind of object, it is mutated in place and the returned value is the original (this object has a place in the program where a field is assigned, so it lives on the heap).
type Q = { a: number; b: string };
const p2: Q = { a: 5, b: "y" };
p2.b = "y"; // Give this object a place where a field is later modified.
const p3 = Object.assign(p2, { a: 6 });
console.log(p3.a, p2.a, p3.b, p3 === p2);
console.log(Object.keys(Object.assign({}, p2)).join(","));
// Two sources with different fields.
type A = { a: number };
type B = { b: string };
const ab = Object.assign({}, { a: 1 } as A, { b: "z" } as B);
console.log(Object.keys(ab).join(","), ab.a, ab.b);
