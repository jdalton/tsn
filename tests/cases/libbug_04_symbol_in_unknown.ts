// libbug_04: String(x) on a symbol value stored in unknown segfaults (SIGSEGV).
// Cause: tag 12 (symbol) of a dynamic value has no branch in tsn_dyn_to_str, so it falls through to default and dereferences it as a class instance.
// Now it produces "Symbol(description)" like Node; statically-typed symbol values can also be converted (previously it reported "this value cannot be converted to a string yet").
// Note that "x" + s / `${s}` throws TypeError in Node (only String() works), and here it still stops as "not supported yet".
const s: unknown = Symbol("abc");
console.log(String(s));
console.log(s === s, typeof s);

const empty: unknown = Symbol();
console.log(String(empty));

const t = Symbol("tag");
console.log(String(t));
console.log(t === s, typeof t);

// A symbol stored in an array can also be String()'d
const box: unknown[] = [s, "plain", 3];
console.log(String(box[0]), String(box[1]), String(box[2]));

// Used as a Map key and an object field value
const m = new Map<unknown, number>();
m.set(s, 1);
m.set(t, 2);
console.log(m.get(s), m.get(t), m.size);
