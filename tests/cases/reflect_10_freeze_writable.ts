// Object.freeze records "frozen" on dictionaries / arrays (was a reject case: freeze recorded nothing, so writable could not be answered)
const o = Object.freeze(JSON.parse('{"a":1}') as object);
const d = Object.getOwnPropertyDescriptor(o, "a");
console.log(d?.writable, d?.enumerable, d?.value);
const p = JSON.parse('{"b":[1]}');
console.log(Object.getOwnPropertyDescriptor(p, "b")?.writable);
