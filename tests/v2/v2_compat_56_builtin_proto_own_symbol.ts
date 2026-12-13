// core-js-pure (babel runtime-corejs3: xregexp) defines Function.prototype[Symbol("Symbol.metadata")] = null when the
// platform has no Symbol.metadata: a symbol the program made as a key on a built-in prototype is no closed-world fact.
// (Well-known symbols stay the runtime's: tests/v2 has the refusals.)
const META = Symbol("Symbol.metadata"), TAG = Symbol("tag");
function f() {}
const read = (o: any, k: symbol) => (o as any)[k];
const call = (o: any, k: symbol) => (o as any)[k]();
console.log(read(f, META), META in f, Object.getOwnPropertySymbols(Function.prototype).includes(META));
Object.defineProperty(Function.prototype, META, { value: null });
console.log(read(f, META), META in f, read(class A {}, META), Object.getOwnPropertyDescriptor(Function.prototype, META)!.writable);
console.log(read([], TAG), read("s", TAG), read(1, TAG), read({}, TAG));
(Array.prototype as any)[TAG] = function (this: any) { return "array:" + this.length; };
(String.prototype as any)[TAG] = function (this: any) { return "string:" + this.length; };
Object.defineProperty(Object.prototype, TAG, { value: "plain", configurable: true, writable: true });
console.log(call([1, 2], TAG), call("abc", TAG), read({}, TAG), read(5, TAG), read(f, TAG));
delete (Object.prototype as any)[TAG];
console.log(read({}, TAG), read(f, TAG), call([3], TAG));
const own = { [TAG]: 1 };
console.log(read(own, TAG), Object.keys(Function.prototype).length, typeof read(Symbol.prototype, TAG));
export {};
