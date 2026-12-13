// expect-error: [Symbol.iterator] read as a value (the value is used another way
// tsn's `x[Symbol.iterator]` value is bound to x (src/codegen/itervalue.rs): calling it with another receiver would iterate x
// instead of the receiver given, so it is refused.
const a = [1, 2];
const b = [3, 4];
const it = a[Symbol.iterator];
const other: Iterable<number> = { [Symbol.iterator]: () => it.call(b) };
console.log([...other].join(","));
