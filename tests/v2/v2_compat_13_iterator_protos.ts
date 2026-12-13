export {};
// whatwg-url (webidl2js utils.js) takes the iterator prototypes from a generator / an array iterator at module load.
const AsyncIteratorPrototype = Object.getPrototypeOf(Object.getPrototypeOf(async function* () {}).prototype);
const IteratorPrototype = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
console.log(typeof AsyncIteratorPrototype[Symbol.asyncIterator], typeof IteratorPrototype[Symbol.iterator]);
const GeneratorFunction = Object.getPrototypeOf(function* () {});
const AsyncGeneratorFunction = Object.getPrototypeOf(async function* () {});
console.log(Object.prototype.toString.call(GeneratorFunction), Object.prototype.toString.call(AsyncGeneratorFunction), GeneratorFunction !== AsyncGeneratorFunction);
console.log(Object.getPrototypeOf(GeneratorFunction) === Function.prototype, Object.getPrototypeOf(function () {}) === Function.prototype, Object.getPrototypeOf(async function () {}) !== undefined);
console.log(typeof GeneratorFunction.prototype.next, typeof AsyncGeneratorFunction.prototype.next, typeof GeneratorFunction.prototype[Symbol.iterator]);
// an object made from %AsyncIteratorPrototype% is its own async iterator
const it: any = Object.create(AsyncIteratorPrototype);
console.log(it[Symbol.asyncIterator]() === it, Object.getPrototypeOf(AsyncIteratorPrototype) === Object.prototype);
async function* gen() { yield 1; yield 2; }
async function main() {
  const out: number[] = [];
  for await (const x of gen()) out.push(x);
  const g = gen();
  console.log(out.join(), g[Symbol.asyncIterator]() === g, Reflect.getPrototypeOf(gen) === AsyncGeneratorFunction, typeof gen, gen.length, gen.name);
}
main();
function* sync() { yield "a"; }
console.log([...sync()].join(), Object.getPrototypeOf(sync) === GeneratorFunction, Object.getOwnPropertyNames(function () {}).includes("arguments"));
