// async / generator / async generator functions have their own [[Prototype]] (%AsyncFunction.prototype% ...: tag, constructor;
// they had Function.prototype, so Object.prototype.toString said [object Function] and constructor.name "Function" — async.js's
// isAsync, co's isGeneratorFunction), and the built-ins' @@toStringTag data properties (Map, Set, Promise, JSON, iterators ...)
const af: any = async function () {}; const g: any = function* () {}; const ag: any = async function* () {}; const ar: any = async () => 1;
console.log(Object.prototype.toString.call(af), Object.prototype.toString.call(g), Object.prototype.toString.call(ag), Object.prototype.toString.call(ar));
console.log(af[Symbol.toStringTag], g[Symbol.toStringTag], ag[Symbol.toStringTag], ar[Symbol.toStringTag]);
console.log(af.constructor.name, g.constructor.name, ag.constructor.name, ar.constructor.name);
console.log(af instanceof Function, Object.getPrototypeOf(af) === Function.prototype, Object.getPrototypeOf(Object.getPrototypeOf(af)) === Function.prototype);
class K { async m() {} static async s() {} }
console.log((new K() as any).m[Symbol.toStringTag], (K as any).s.constructor.name);
const AF = af.constructor;
console.log(typeof AF, AF.name, AF === Function);
const G: any = globalThis;
const gen = Object.getPrototypeOf(function* () {});
const agen = Object.getPrototypeOf(async function* () {});
const list: [string, any][] = [["Map.prototype", Map.prototype], ["Set.prototype", Set.prototype], ["WeakMap.prototype", WeakMap.prototype], ["WeakSet.prototype", WeakSet.prototype],
  ["Promise.prototype", Promise.prototype], ["ArrayBuffer.prototype", ArrayBuffer.prototype], ["DataView.prototype", DataView.prototype], ["Symbol.prototype", Symbol.prototype],
  ["BigInt.prototype", BigInt.prototype], ["JSON", JSON], ["Math", Math], ["Reflect", Reflect], ["Atomics", G.Atomics], ["WeakRef.prototype", G.WeakRef.prototype],
  ["FinalizationRegistry.prototype", G.FinalizationRegistry.prototype], ["GeneratorFunction.prototype", gen], ["Generator.prototype", gen.prototype],
  ["AsyncGeneratorFunction.prototype", agen], ["AsyncGenerator.prototype", agen.prototype], ["AsyncFunction.prototype", Object.getPrototypeOf(async function () {})],
  ["ArrayIterator", Object.getPrototypeOf([].values())], ["MapIterator", Object.getPrototypeOf(new Map().values())], ["SetIterator", Object.getPrototypeOf(new Set().values())],
  ["RegExpStringIterator", Object.getPrototypeOf("a".matchAll(/a/g))], ["SharedArrayBuffer.prototype", G.SharedArrayBuffer.prototype]];
for (const [n, o] of list) {
  const d = Object.getOwnPropertyDescriptor(o, Symbol.toStringTag);
  let s = "?"; try { s = Object.prototype.toString.call(Object.create(o)); } catch (e) { s = "throws " + (e as Error).message; }
  console.log(n, d ? JSON.stringify([d.value, d.writable, d.enumerable, d.configurable, typeof d.get]) : "none", s);
}
async function named() {}
console.log(named, function* gn() {}, async function* agn() {}, [named]);
