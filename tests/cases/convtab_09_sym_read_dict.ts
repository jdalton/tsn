// Reading a symbol-keyed property through `as any` on a dictionary (a dynamic value): dictionaries hold string keys only, so the read
// is undefined even when the dictionary has the string key the compiler uses as the symbol field's name ("sym_tag").
const tag: unique symbol = Symbol("tag");

const o = { a: 1, [tag]: 2 };
console.log(o[tag]);
const r: Record<string, number> = JSON.parse('{"sym_tag": 7, "b": 8}');
console.log((r as any)[tag], r["sym_tag"]);
const d: any = JSON.parse('{"sym_tag": 9}');
console.log(d[tag]);
console.log((o as any)[tag]);
