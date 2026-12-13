export {};
// %IteratorPrototype%, reached as libraries do, and iterators that inherit from it
const ES = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
console.log(typeof ES[Symbol.iterator], Object.getPrototypeOf(ES) === Object.prototype);
class Fast {
  #n = 0;
  constructor(private max: number) {}
  next(): IteratorResult<number> { return this.#n < this.max ? { value: this.#n++, done: false } : { value: undefined, done: true }; }
}
delete (Fast.prototype as any).constructor;
Object.setPrototypeOf(Fast.prototype, ES);
Object.defineProperties(Fast.prototype, {
  [Symbol.toStringTag]: { value: "Fast Iterator", writable: false, enumerable: false, configurable: true },
  next: { writable: true, enumerable: true, configurable: true },
});
const mk = (n: number): any => new Fast(n);
console.log(mk(1)[Symbol.iterator]() instanceof Fast, Symbol.iterator in mk(1), String(mk(1)));
for (const x of mk(3)) console.log("for", x);
console.log([...mk(3)], Array.from(mk(2)), new Set(mk(2)).size);
function* del(): Generator<number> { const r = yield* mk(3); yield r === undefined ? 10 : 20; }
console.log([...del()]);
const [a, b, ...c] = mk(5);
console.log(a, b, c);
for (const it of [[1][Symbol.iterator](), new Map([[1, 2]]).entries(), new Set([1]).values(), "x"[Symbol.iterator](), "aXb".matchAll(/X/g), (function* () { yield 1; })()] as any[]) {
  let p = it;
  while (p && p !== ES) p = Object.getPrototypeOf(p);
  console.log(p === ES, it[Symbol.iterator]() === it);
}
console.log(ES[Symbol.iterator].name, ES[Symbol.iterator].call(ES) === ES);
// Map and Set from iterables that are not arrays
let closed = 0;
function* ents(): Generator<any> { try { yield ["a", 1]; yield ["b", 2]; yield ["a", 3]; yield 7; yield ["c", 1]; } finally { closed++; } }
function* good(): Generator<[string, number]> { yield ["a", 1]; yield ["b", 2]; yield ["a", 3]; }
console.log([...new Map(good())], [...new Set(good())].length, [...new Set(mk(3))]);
try { new Map(ents()); } catch (e) { console.log(String(e), closed); }
try { new Set({} as any); } catch (e) { console.log(String(e)); }
