export {};
// Function.prototype.toString of the runtime's own constructors and methods: "function Name() { [native code] }"
// (openai's EventStream.mjs compares them at module init)
const ts = Function.prototype.toString;
for (const f of [Error, TypeError, RangeError, Date, Function, Map, Set, Promise, RegExp, Symbol]) console.log(ts.call(f));
console.log(ts.call([].push), ts.call(Error.prototype.toString));
console.log(ts.call(Error) === String(Error));
for (const f of [ArrayBuffer, Uint8Array, Float64Array, DataView, Object.getPrototypeOf(Uint8Array)]) console.log(ts.call(f));
