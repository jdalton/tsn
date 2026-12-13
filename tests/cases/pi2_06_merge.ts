// The same object flows from one object type to another with more fields (KeyedSnapshot = Snapshot & { key?: ... }), and the fields get modified:
// Cannot copy a separate one; the two types share one struct (pi's contracts/declare.ts keyedSnapshot)
type Snapshot = { bytes: boolean; normal: string; schema: number };
type Kind = { name: string; arity: number };
type KeyedSnapshot = Snapshot & { readonly key?: Kind };
function snapshotSchema(n: number): Snapshot {
  return { bytes: n > 1, normal: "n" + n, schema: n };
}
function keyedSnapshot(n: number, key: Kind | undefined): KeyedSnapshot {
  const snapshot = snapshotSchema(n);
  if (key === undefined) return snapshot;
  return { ...snapshot, key };
}
const s = snapshotSchema(3);
const all: Snapshot[] = [s];
const k1 = keyedSnapshot(1, undefined);
const k2 = keyedSnapshot(2, { name: "k", arity: 2 });
k1.normal = "changed";
all.push(k1, k2);
for (const x of all) console.log(x.bytes, x.normal, x.schema);
console.log(k1.key === undefined, k2.key?.name, k2.key?.arity);
// The same object: modifying one side is visible from the other
function asKeyed(x: Snapshot): KeyedSnapshot {
  return x;
}
const kk = asKeyed(s);
s.schema = 99;
console.log(kk.schema, kk === s, JSON.stringify(kk), JSON.stringify(k2));
// Between arrays of objects (the container is shared, cannot copy)
type Bounds = { min?: number; max?: number };
type Range = { min?: number; max?: number; step?: number };
const rs: Range[] = [{ min: 1, step: 2 }];
const bs: Bounds[] = rs;
bs.push({ max: 5 });
rs[0].min = 7;
console.log(rs.length, bs[0].min, rs[1].max, rs[1].step);
