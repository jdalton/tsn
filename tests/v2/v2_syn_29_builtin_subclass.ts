export {};
// Built-in subclassing: the instance gets the subclass prototype through newTarget (Array, Map, Set, Error, typed arrays);
// Array species: map / filter / slice / splice / concat / flat / flatMap on a subclass instance make subclass instances
class A extends Array<number> {
  sum() { let s = 0; for (const x of this) s += x; return s; }
}
const a = new A(); a.push(1, 2, 3);
console.log("A", a instanceof A, a instanceof Array, Array.isArray(a), a.length, a.sum(), Object.getPrototypeOf(a) === A.prototype, a.constructor === A);
console.log(a, JSON.stringify(a), String(a));
const m = a.map((x) => x * 2) as A, f = a.filter((x) => x > 1) as A, sl = a.slice(1), c = a.concat([9]) as A, fl = a.flat(), fm = a.flatMap((x) => [x, x]);
console.log(m instanceof A, m.sum(), f instanceof A, f.sum(), sl instanceof A, sl.length, c instanceof A, c.sum(), fl instanceof A, fm instanceof A, fm.length);
const sp = a.splice(0, 1) as A;
console.log(sp instanceof A, sp.sum(), a.length, a.sum());
class Z extends Array<number> {
  constructor(n: number) { super(n); this.fill(0); }
}
const z = new Z(3);
console.log("Z", z instanceof Z, z.length, z.join(","));
const z2 = z.map((x, i) => x + i);
console.log(z2 instanceof Z, z2.join(","));
const z3 = A.from([4, 5]) as A, z4 = A.of(7, 8, 9) as A;
console.log(z3 instanceof A, z3.sum(), z4 instanceof A, z4.sum(), z4.length);
// a plain array stays plain; Symbol.species
console.log([1, 2].map((x) => x) instanceof A, Array[Symbol.species] === Array, (A as any)[Symbol.species] === A);
class NoSpecies extends Array<number> { static get [Symbol.species]() { return Array; } }
const ns = new NoSpecies(); ns.push(1);
console.log(ns.map((x) => x) instanceof NoSpecies, Array.isArray(ns.map((x) => x)));
// Map / Set / Error / typed array subclasses
class M extends Map<string, number> { inc(k: string) { this.set(k, (this.get(k) ?? 0) + 1); return this; } }
const mm = new M([["a", 1]]); mm.inc("a").inc("b");
console.log("M", mm instanceof M, mm instanceof Map, mm.size, mm.get("a"), mm.get("b"));
class S extends Set<number> { addAll(xs: number[]) { for (const x of xs) this.add(x); return this; } }
const ss = new S([1]); ss.addAll([2, 3, 1]);
console.log("S", ss instanceof S, ss instanceof Set, ss.size, [...ss].join(","));
class E extends Error { code = 7; constructor(msg: string) { super(msg); this.name = "E"; } desc() { return this.name + ":" + this.message + ":" + this.code; } }
const e = new E("boom");
console.log("E", e instanceof E, e instanceof Error, e.desc(), String(e));
class TE extends TypeError { k() { return 1; } }
const te = new TE("t");
console.log("TE", te instanceof TE, te instanceof TypeError, te.k(), te.message);
class B extends Uint8Array { first() { return this[0]; } }
const b = new B(4); b[0] = 9;
console.log("B", b instanceof B, b instanceof Uint8Array, b.length, b.first());
