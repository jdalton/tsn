// A struct with a symbol-keyed field passed to a read-only Record<string, V> parameter (codegen/snapshot.rs: the struct is copied into
// a dictionary for the call). The symbol-keyed property must not become a string key of the dictionary: in JS `r["sym_tag"]` is
// undefined and "sym_tag" in r is false. (The copy used to store the field under the string key "sym_tag".)
const tag: unique symbol = Symbol("tag");

function probe(r: Record<string, number>): string {
  return String(r["sym_tag"]) + " " + ("sym_tag" in r) + " " + r["a"];
}

const o = { a: 1 } as { a: number; [tag]?: number };
console.log(probe(o));
