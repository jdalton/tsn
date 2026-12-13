// 期望运行时报错：TsnUnsupportedError
// 退出码：1
// A struct holding a symbol-keyed property copied into a Record<string, V> (objrec.rs obj_to_rec -> convert.rs val_to_rec): JS keeps the
// symbol-keyed property on the same object, so reading it back through the dictionary gives its value. tsn's dictionary holds string
// keys only: the copy used to drop the property silently (read back as undefined); now it stops where it runs (codegen/convtab.rs
// symbol-key carry, as codegen/symdict.rs does for spreads and Object.assign). (Before w-convtable2 the snapshot copy of snapshot.rs stored
// the field under the string key "sym_tag" and the read found it there: right output by accident.)
const tag: unique symbol = Symbol("tag");

function back(r: Record<string, number>): unknown {
  return (r as any)[tag];
}

const o = { a: 1, [tag]: 3 };
console.log(Object.keys(o).join(","));
console.log(back(o));
