export {};
// Object.prototype members that were missing, BigInt keys of Map / Set, BigInt toString's radix message
const keys = ["toString", "__proto__", "toLocaleString", "isPrototypeOf", "propertyIsEnumerable", "__defineGetter__", "__lookupSetter__", "map"];
for (const k of keys) console.log(k, k in Object.prototype);
const o: any = {};
o.__defineGetter__("g", () => 1);
o.__defineSetter__("s", function (this: any, v: number) { this.v = v; });
o.s = 5;
const d = Object.getOwnPropertyDescriptor(o, "g")!;
console.log(o.g, o.v, typeof d.get, d.enumerable, d.configurable, o.__lookupGetter__("g") === d.get, o.__lookupSetter__("g"), o.__lookupGetter__("v"));
console.log(({} as any).__lookupGetter__("__proto__").name, Object.create(o).__lookupGetter__("g") === d.get);
console.log([].propertyIsEnumerable("length"), [1].propertyIsEnumerable(0), o.propertyIsEnumerable("g"), o.propertyIsEnumerable("nope"), "ab".propertyIsEnumerable.call("ab", 1));
console.log(Object.prototype.isPrototypeOf([]), Array.prototype.isPrototypeOf({}), Array.prototype.isPrototypeOf([]), Object.prototype.isPrototypeOf.call(null, 5), Object.prototype.isPrototypeOf(Object.create(null)));
class A {} class B extends A {}
console.log(A.prototype.isPrototypeOf(new B()), B.prototype.isPrototypeOf(new A()), Function.prototype.isPrototypeOf(B));
function err(f: () => unknown): void { try { console.log(f()); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message); } }
err(() => (Object.prototype as any).__defineGetter__.call({}, "x", 5 as any));
err(() => Object.prototype.isPrototypeOf.call(null, {}));
err(() => Object.prototype.propertyIsEnumerable.call(null, "x"));
err(() => (Object.prototype as any).__lookupGetter__.call(null, "x"));
const s = new Set<bigint>([1n, 2n ** 64n, 1n, 2n ** 64n, -0n, 0n]);
console.log(s.size, s.has(1n), s.has(2n ** 64n), s.has(2n ** 64n + 1n), [...s]);
const m = new Map<bigint, string>(); m.set(10n ** 20n, "a"); m.set(10n ** 20n, "b"); m.set(-(10n ** 20n), "c");
console.log(m.size, m.get(10n ** 20n), m.get(-(10n ** 20n)), m.has(5n));
err(() => (5n).toString(1));
