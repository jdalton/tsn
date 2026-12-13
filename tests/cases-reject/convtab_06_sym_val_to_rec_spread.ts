// 期望运行时报错：TsnUnsupportedError
// 退出码：1
// A by-value struct with a symbol-keyed field copied into a Record<string, V> (convert.rs val_to_rec). JS keeps the symbol-keyed
// property on the object, so reading it back through the dictionary gives its value. tsn's dictionary holds string keys only, so the
// copy must not drop the property silently: it stops where it runs (TsnUnsupportedError, the codegen/symdict.rs rule) when the field
// holds a value.
const tag: unique symbol = Symbol("tag");

const o = { a: 1, [tag]: 3 };
const r: Record<string, number> = o;
console.log(Object.keys(r).length, (r as any)[tag]);
