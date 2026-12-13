export {};
// A class that extends Map / Set and defines its own `size` (quick-lru): the subclass's getter answers, not the
// collection's internal count.
class Counted extends Map<string, number> { #n = 7; get size(): number { return this.#n; } }
class Wrapped extends Set<number> { get size(): number { return 42; } has(_v: number): boolean { return true; } }
class Plain extends Map<string, number> {}
class Twice extends Map<string, number> { get size(): number { return super.size * 2; } }
const c = new Counted(), w = new Wrapped(), p = new Plain(), t = new Twice();
c.set("a", 1); p.set("a", 1); p.set("b", 2); t.set("x", 1); t.set("y", 2); t.set("z", 3);
console.log(c.size, w.size, w.has(1), Object.getOwnPropertyDescriptor(Counted.prototype, "size") !== undefined);
console.log(p.size, t.size, new Map([[1, 2]]).size, new Set([1, 2, 3]).size);
const asMap: Map<string, number> = c, asSet: Set<number> = w;
console.log(asMap.size, asSet.size, "size" in c, Reflect.get(c, "size"), (p as any)["size"]);
function total(ms: Map<string, number>[]): number { let n = 0; for (const m of ms) n += m.size; return n; }
console.log(total([c, p, t, new Map([["k", 1]])]), total([new Map(), p]));
// defined later on the subclass prototype
class Late extends Set<string> {}
const l = new Late(["a", "b"]);
console.log(l.size);
Object.defineProperty(Late.prototype, "size", { get() { return -1; }, configurable: true });
console.log(l.size, new Late().size);
delete (Late.prototype as any).size;
console.log(l.size);
