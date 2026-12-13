// Struct -> struct copy into a narrower type (extra.rs narrow_copy, the Obj -> Obj cell): the copy carries the presence of optional
// fields (w68's ABSENT / present-undefined entries, codegen/shapekeys.rs), so `"b" in x` on the narrowed object answers as on the original.
type A = { a: number; b?: number; c: string };
type B = { b?: number; c: string };

function hasB(x: B): string {
  return x.c + ":" + ("b" in x) + ":" + String(x.b);
}

const xs: A[] = [{ a: 1, c: "x" }, { a: 2, b: undefined, c: "y" }, { a: 3, b: 4, c: "z" }];
for (const x of xs) console.log(hasB(x), "b" in x);
