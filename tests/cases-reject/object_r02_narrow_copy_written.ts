// expect-error: error[TSN2011]: conversion between two object types with different fields or storage is not supported yet ({f: f(?n)n, n: n, tag: ?s} → {f: f()n, n: n})
// An object that must be copied before it can be converted (one extra optional field, a function field with a different signature), where a copied field is later assigned:
// The copy and the original would each be mutated independently (in JS they are the same object); this must be rejected explicitly, not silently miscompiled.
type A = { n: number; tag?: string; f: (x?: number) => number };
type B = { n: number; f: () => number };
const a: A = { n: 1, f: (x?: number) => (x ?? 0) + 1 };
const b: B = a;
a.n = 5;
console.log(b.n, b.f());
