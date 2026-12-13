// A struct with a symbol-keyed field used as a Record<string, V> (obj_to_rec / val_to_rec copies): JS copies only string keys into
// Object.keys / entries; the symbol-keyed property must never show up as a string key (codegen/convtab.rs: symbol keys refused or guarded).
// w-convtable2: val_to_rec now guards the symbol-keyed field (it used to drop it): `o` holds a value there, so the copy stops where it
// runs (listed in tests/gate-unsupported.txt) — JS would keep the property on the object the Record sees.
const tag: unique symbol = Symbol("tag");

function keysOf(r: Record<string, number>): string {
  return Object.keys(r).join(",") + " / " + Object.entries(r).map(([k, v]) => k + "=" + v).join(",");
}

const o = { a: 1, b: 2, [tag]: 3 };
console.log(keysOf(o));
const p: { x: number; [tag]?: number } = { x: 5 };
console.log(keysOf(p));
console.log(o[tag], p[tag]);
