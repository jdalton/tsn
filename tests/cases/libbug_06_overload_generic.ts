// libbug_06: overload declaration + generic implementation + a call makes codegen panic (Option::unwrap() gets None).
// Cause: the generic call takes value_declaration(), which when overloaded may be the signature without a function body, so unwrap gets None when generating the body.
// superstruct's literal / enums / instance / map / set all have this shape.
function f<T extends string>(c: T): { t: T };
function f<T>(c: T): any { return { t: c } }
console.log(f("on").t);

// With default type parameters (uuid's shape)
function first<T, R = string>(xs: T[], g: (x: T) => R): R;
function first<T, R>(xs: T[], g: (x: T) => R): R | undefined {
  if (xs.length === 0) return undefined;
  return g(xs[0]);
}
console.log(first([1, 2, 3], (x) => x * 2));
console.log(first(["a"], (x) => x.length));

// Overload + generic implementation, with the type parameter used in the implementation body
function box<T>(v: T): { v: T; kind: string };
function box<T>(v: T): { v: T; kind: string } {
  return { v: v, kind: typeof v };
}
const b1 = box(42);
const b2 = box("hi");
console.log(b1.v, b1.kind, b2.v, b2.kind);
