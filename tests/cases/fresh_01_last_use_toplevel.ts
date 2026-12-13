// The last use of a top-level local array literal (codegen/facts_fresh.rs last_use_fresh_local): `as` is never read again after
// `bs = as`, so copying it into B's element representation cannot be told apart from sharing it (formerly rejected, see reject_32).
interface A { v: number; id: number }
interface B { v: number | string; id: number }
const as: A[] = [{ v: 1, id: 1 }];
const bs: B[] = as;
bs.push({ v: "s", id: 2 });
for (const b of bs) console.log(b.v, b.id);
