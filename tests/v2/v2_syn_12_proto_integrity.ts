export {};
// design §1.5: [[SetPrototypeOf]] (Object.setPrototypeOf, Reflect.setPrototypeOf, __proto__, Object.create, literal
// `__proto__:`), preventExtensions / seal / freeze and their tests; no error paths here (they need try/catch)
const animal = { kind: "animal", speak() { return "I am " + this.kind; } };
const dog = { kind: "dog", bark() { return "woof"; } };
const o: any = { kind: "o" };
console.log(Object.getPrototypeOf(o) === Object.prototype, o.speak);
Object.setPrototypeOf(o, animal);
console.log(o.speak(), Object.getPrototypeOf(o) === animal, o instanceof Object);
// objects with the same keys switched to the same prototype share behaviour (and a hidden class)
const xs: any[] = [];
for (let i = 0; i < 4; i++) { const x = { kind: "x" + i }; Object.setPrototypeOf(x, i % 2 ? animal : dog); xs.push(x); }
console.log(xs.map((x) => (x.speak ? x.speak() : x.bark())).join(","));
// changing a prototype's prototype is seen through the chain
Object.setPrototypeOf(dog, animal);
console.log(xs[0].speak(), xs[0].bark());
// null prototypes
const bare = Object.create(null);
bare.a = 1;
console.log(bare, Object.getPrototypeOf(bare), "toString" in bare);
const lit = { __proto__: animal, kind: "lit" } as any;
console.log(lit.speak(), lit, Object.keys(lit));
const litNull = { x: 1, "__proto__": null } as any;
console.log(litNull, Object.getPrototypeOf(litNull));
const litPrim = { __proto__: 5, y: 2 } as any;
console.log(Object.getPrototypeOf(litPrim) === Object.prototype, litPrim);
const __proto__ = { q: 1 };
const short = { __proto__ } as any;
const comp = { ["__proto__"]: { z: 1 } } as any;
console.log(Object.getPrototypeOf(short) === Object.prototype, short, Object.getPrototypeOf(comp) === Object.prototype, comp);
// the __proto__ accessor
const viaAcc: any = {};
viaAcc.__proto__ = dog;
console.log(viaAcc.bark(), viaAcc.__proto__ === dog, ({} as any).__proto__ === Object.prototype);
viaAcc.__proto__ = 7;
console.log(Object.getPrototypeOf(viaAcc) === dog);
console.log(Reflect.setPrototypeOf(viaAcc, null), Object.getPrototypeOf(viaAcc));
// cycles are refused by Reflect.setPrototypeOf
const ca = {}; const cb = Object.create(ca);
console.log(Reflect.setPrototypeOf(ca, cb), Reflect.setPrototypeOf(ca, ca), Reflect.setPrototypeOf(cb, null));
// class instances
class Point { constructor(public x: number, public y: number) {} norm() { return Math.abs(this.x) + Math.abs(this.y); } }
class Point3 extends Point { z = 3; norm() { return super.norm() + this.z; } }
const p: any = new Point(1, -2);
console.log(p.norm(), p);
Object.setPrototypeOf(p, Point3.prototype);
console.log(p.norm(), p instanceof Point3, p);
// a placeholder that becomes the instance (the lazySchema pattern without the proxy)
const ph: any = {};
Object.setPrototypeOf(ph, Point.prototype);
Object.assign(ph, new Point(5, 5));
console.log(ph.norm(), ph instanceof Point, ph);

// integrity levels
const fr = Object.freeze({ a: 1, n: { b: 2 }, get g() { return 9; } });
console.log(Object.isFrozen(fr), Object.isSealed(fr), Object.isExtensible(fr), Object.isFrozen(fr.n), fr.g, fr);
console.log(Reflect.set(fr, "a", 2), Reflect.set(fr, "c", 2), fr.a, Object.keys(fr));
const se = Object.seal({ a: 1, b: [1] });
se.a = 5;
console.log(Object.isSealed(se), Object.isFrozen(se), se, Reflect.set(se, "c", 1), Reflect.deleteProperty(se, "a"));
const ne = Object.preventExtensions({ a: 1, b: 2 });
delete (ne as any).b;
ne.a = 3;
console.log(Object.isExtensible(ne), Object.isSealed(ne), ne, Reflect.set(ne, "z", 1), Reflect.preventExtensions(ne));
console.log(Object.isFrozen(Object.preventExtensions({})), Object.isFrozen(Object.preventExtensions({ a: 1 })), Object.isSealed(Object.seal({})));
console.log(Object.isFrozen(1), Object.isSealed("s"), Object.isExtensible(1), Object.freeze(5), Object.isExtensible({}));
// arrays
const fa = Object.freeze([1, 2, 3]);
console.log(Object.isFrozen(fa), Reflect.set(fa, 0, 9), Reflect.set(fa, 5, 9), Reflect.set(fa, "length", 0), fa, fa.length);
console.log(fa.map((x) => x * 2), fa.slice(1), fa.indexOf(2), JSON.stringify(Object.getOwnPropertyDescriptor(fa, 0)));
const sa = Object.seal([3, 1, 2]);
sa.sort(); sa.reverse(); sa[0] = 7; sa.fill(0, 2);
console.log(sa, Object.isSealed(sa), Object.isFrozen(sa), Reflect.set(sa, 3, 1));
const na = Object.preventExtensions([1, 2, 3, 4]);
na.pop(); na.shift(); na.length = 1; na[0] = 5;
console.log(na, Object.isExtensible(na), Reflect.set(na, 2, 1), Object.isFrozen(Object.preventExtensions([])));
// private fields still work on frozen instances
class Box { #v = 1; static make(): Box { return Object.freeze(new Box()) as Box; } get v() { return this.#v; } set v(x) { this.#v = x; } }
const bx = Box.make();
bx.v = 42;
console.log(bx.v, Object.isFrozen(bx));
// a frozen prototype: the inherited read-only property cannot be shadowed by [[Set]], but defineProperty-free spreads copy
const fp = Object.freeze({ shared: 1 });
const kid = Object.create(fp);
console.log(Reflect.set(kid, "shared", 2), kid.shared, Object.keys(kid), { ...fp, shared: 3 });
// tagged template strings are frozen
const tag = (s: TemplateStringsArray, ..._v: unknown[]) => [Object.isFrozen(s), Object.isFrozen(s.raw)];
console.log(tag`a${1}b`);
// Proxy: setPrototypeOf / preventExtensions / isExtensible traps and the default forwarding
const target: any = {};
const px = new Proxy(target, {});
Object.setPrototypeOf(px, dog);
console.log(Object.getPrototypeOf(target) === dog, px.bark(), Object.isExtensible(px));
Object.preventExtensions(px);
console.log(Object.isExtensible(target), Object.isFrozen(px));
const logged: string[] = [];
const px2 = new Proxy({}, {
  setPrototypeOf(t, v) { logged.push("setPrototypeOf"); return Reflect.setPrototypeOf(t, v); },
  preventExtensions(t) { logged.push("preventExtensions"); return Reflect.preventExtensions(t); },
  isExtensible(t) { logged.push("isExtensible"); return Reflect.isExtensible(t); },
});
console.log(Reflect.setPrototypeOf(px2, animal), Object.isExtensible(px2), Reflect.preventExtensions(px2), Object.isExtensible(px2), logged.join(","));
const px3 = new Proxy({}, { setPrototypeOf: () => false });
console.log(Reflect.setPrototypeOf(px3, {}));
