// typeof x[Symbol.asyncIterator] (openai SDK internal/uploads.ts isAsyncIterable on `any`): async generators and instances of classes
// with an [Symbol.asyncIterator]() method (own or inherited) are async-iterable, nothing else is (src/codegen/aitertypeof.rs).
const isAsyncIterable = (value: any): boolean =>
  value != null && typeof value === "object" && typeof value[Symbol.asyncIterator] === "function";
class Src { async *[Symbol.asyncIterator]() { yield 1; } }
class Sub extends Src { tag = "sub"; }
class Plain { x = 1; }
async function* gen() { yield 1; }
console.log(isAsyncIterable(new Src()), isAsyncIterable(new Sub()), isAsyncIterable(new Plain()));
console.log(isAsyncIterable([1]), isAsyncIterable({ a: 1 }), isAsyncIterable("s"), isAsyncIterable(null), isAsyncIterable(undefined), isAsyncIterable(3));
const g = gen();
console.log(typeof g[Symbol.asyncIterator]);
const s: Src = new Sub();
const p: Plain = new Plain();
console.log(typeof s[Symbol.asyncIterator], typeof (p as any)[Symbol.asyncIterator]);
