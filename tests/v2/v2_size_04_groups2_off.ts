// A program that names none of Math, Map / Set, Proxy, Reflect or the case methods leaves those groups out
// (src/emit_c.rs group_inits): the object operations that reach a proxy through hooks when one exists (rt/tsn2_obj.h
// tsn2_pxh) keep working on ordinary objects.
class A { x = 1; get y() { return 2; } m() { return "m"; } }
class B extends A { z = 3; }
const b = new B();
const o: any = { a: 1, b: { c: [1, 2] } };
console.log(b, b.y, b.m(), b instanceof A, "x" in b, "q" in b, Object.keys(b), Object.values(o), Object.entries(o));
delete o.a;
o.d = 4;
console.log(o, Object.getOwnPropertyDescriptor(o, "d"), Object.getPrototypeOf(b) === B.prototype, Object.isFrozen(o));
const f = Object.freeze({ k: 1 });
console.log(Object.isFrozen(f), Object.isSealed(f), Object.isExtensible(f), Object.isExtensible(o));
const p = Object.setPrototypeOf({ own: 1 }, { inherited: 2 });
console.log(p.inherited, { ...p }, Object.assign({}, b), [..."héllo"], [...[1, 2, 3].entries()]);
function g(this: unknown, ...xs: number[]) { return xs.length; }
console.log(g.call(null, 1, 2), g.apply(null, [1, 2, 3]), new (class C { constructor(public v: number) {} })(5));
