export {};
// %IteratorPrototype% taken from an array's iterator, as undici's Headers / FormData iterators do
const proto: any = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
console.log(typeof proto, proto !== null && typeof proto[Symbol.iterator]);
class Fast {
  #a: string[]; #i = 0;
  constructor(a: string[]) { this.#a = a; }
  next(): any { return this.#i < this.#a.length ? { value: [String(this.#i), this.#a[this.#i++]], done: false } : { value: undefined, done: true }; }
}
delete (Fast.prototype as any).constructor;
Object.setPrototypeOf(Fast.prototype, proto);
Object.defineProperties(Fast.prototype, {
  [Symbol.toStringTag]: { writable: false, enumerable: false, configurable: true, value: "Fast Iterator" },
  next: { writable: true, enumerable: true, configurable: true },
});
const it: any = new Fast(["x", "y"]);
console.log(it[Symbol.iterator]() === it, Object.prototype.toString.call(it));
for (const [k, v] of new Fast(["p", "q"]) as any) console.log(k, v);
function mk(kind: string): any { return kind === "entries" ? new Fast(["r"]) : null; }
const src: any = { entries: () => mk("entries") };
for (const [name, value] of src.entries()) console.log(name, value);
console.log([...(new Fast(["s"]) as any)].join());
const gp: any = Object.getPrototypeOf(Object.getPrototypeOf(new Map()[Symbol.iterator]()));
console.log(gp === proto);
const sp: any = Object.getPrototypeOf(Object.getPrototypeOf(new Set([1]).values()));
console.log(sp === proto, Object.getPrototypeOf(proto) === Object.prototype);
function* g() { yield 1; yield 2; }
console.log([...g()].join(), g()[Symbol.iterator] !== undefined, proto.isPrototypeOf(g()), proto.isPrototypeOf([].keys()), proto.isPrototypeOf(new Map().keys()));
for (const x of [5, 6].values()) console.log(x);
for (const [k, v] of new Map([["a", 1]])) console.log(k, v);
