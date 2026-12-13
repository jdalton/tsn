// Struct -> dictionary copies (pi2.rs fresh_struct_to_rec, objrec.rs obj_to_rec, convert.rs val_to_rec) carry the presence of
// optional fields (w68's ABSENT state, codegen/shapekeys.rs): an optional field holding undefined is a key when it was written
// (present, undefined) and not a key when it was left out (absent); a field holding null is a key.
type Opts = { a: number; b?: number; c?: string | null };

function keysOf(r: Record<string, unknown>): string {
  return Object.keys(r).join(",") + " | " + Object.entries(r).map(([k, v]) => k + "=" + String(v)).join(",");
}

function mk(i: number): Opts {
  if (i === 0) return { a: 1 };
  if (i === 1) return { a: 2, b: undefined };
  if (i === 2) return { a: 3, b: 4, c: null };
  return { a: 4, c: i > 5 ? "x" : undefined };
}

for (let i = 0; i < 7; i++) {
  const o = mk(i);
  console.log(i, keysOf(o));
}
// fresh: the literal is converted directly
console.log(keysOf({ a: 9, b: undefined } as Opts));
console.log(keysOf({ a: 9 } as Opts));
