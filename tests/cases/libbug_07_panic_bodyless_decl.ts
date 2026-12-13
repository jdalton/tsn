// libbug_07: jsdiff's diffArrays / typebox's 14 files make codegen panic.
// The cause is the same as libbug_06: the generic call takes the symbol's value_declaration(), which when overloaded is the signature without a function body,
// so f.body().unwrap() is None when generating the function body. Here a minimal shape pins it down (at the start this code panics,
// codegen.rs:4511 Option::unwrap(); now it compiles to match Node byte-by-byte).
function find<T>(xs: T[], f: (x: T) => boolean): T | undefined;
function find<T>(xs: T[], f: (x: T) => boolean): T | undefined {
  for (const x of xs) if (f(x)) return x;
  return undefined;
}
console.log(find([1, 2, 3], (x) => x > 1) ?? -1, find(["a", "b"], (s) => s === "zz") ?? "none");

// Generic + overload + an extra optional parameter in the implementation (the shape around ArrayDiff)
function change<T>(a: T[], b: T[], opts?: number): (T | undefined)[];
function change<T>(a: T[], b: T[], opts?: number): (T | undefined)[] {
  const out: (T | undefined)[] = [];
  for (let i = 0; i < a.length; i++) out.push(a[i] === b[i] ? undefined : b[i]);
  return out;
}
const c = change([1, 2], [1, 3]);
console.log(c.length, c[0] ?? "same", c[1] ?? "same");
