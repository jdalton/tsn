// bugs.md 12-04 (B): `Object.prototype.hasOwnProperty.call(o, k)` is the built-in check, not "the class itself as a value".
const o: Record<string, number> = { a: 1 };
const hasOwn = (x: object, k: string) => Object.prototype.hasOwnProperty.call(x, k);
console.log(Object.prototype.hasOwnProperty.call(o, "a"), Object.prototype.hasOwnProperty.call(o, "b"), hasOwn(o, "a"));
function sum(a: number, b: number) { return a + b; }
console.log(sum.call(null, 2, 3), sum.apply(null, [4, 5]));
