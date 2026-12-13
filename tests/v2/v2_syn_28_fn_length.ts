export {};
// Function.prototype.length: parameters before the first default / rest; bound functions; built-ins; class constructors
const a = (x: number) => x + 1;
function g(x: string, y: string) { return x + y; }
function opt(x: number, y?: number, z = 3, ...r: number[]) { return x + (y ?? 0) + z + r.length; }
function withThis(this: { k: number }, x: number) { return this.k + x; }
type F = ((x: number) => number) | ((x: string, y: string) => string);
function pick(n: number): F { return n ? (x: number) => x + 1 : (x: string, y: string) => x + y; }
const f = pick(1);
console.log(a.length, g.length, opt.length, withThis.length, f.length, pick(0).length);
console.log(((p: number, q = 2, ...r: number[]) => p + q + r.length).length, (() => 0).length, (function (...xs: number[]) { return xs; }).length);
function usesArgs(a: number, b: number) { return arguments.length + a + b; }
console.log(usesArgs.length, usesArgs(1, 2));
const obj = { m(x: number, y: number) { return x * y; }, get v() { return 1; }, async am(x: number) { return x; }, *gm(a: number, b: number) { yield a + b; } };
console.log(obj.m.length, obj.am.length, obj.gm.length);
class C { constructor(public x: number, y: string) {} meth(a: number, b = 1) { return a + b; } static s(a: number, b: number, c: number) { return a + b + c; } }
class D extends C {}
class E {}
class G extends C { constructor() { super(1, ""); } }
console.log(C.length, D.length, E.length, G.length, C.prototype.meth.length, C.s.length);
// bound functions: max(0, target length - bound arguments)
console.log(g.bind(null).length, g.bind(null, "a").length, (g as Function).bind(null, "a", "b", "c").length, g.bind(null, "a").bind(null).length);
// built-ins
console.log(Array.prototype.push.length, Array.prototype.slice.length, Math.max.length, JSON.stringify.length, Object.assign.length,
  String.prototype.replace.length, Promise.prototype.then.length, Map.prototype.set.length, Array.prototype.pop.length, Date.length,
  g.call.length, parseInt.length, Reflect.apply.length, Array.length, Promise.length);
// property attributes: non-writable, non-enumerable, configurable; own; redefinable
const d = Object.getOwnPropertyDescriptor(g, "length")!;
console.log(d.value, d.writable, d.enumerable, d.configurable, Object.hasOwn(g, "length"), "length" in g, Object.keys(g).length);
const nd = Object.getOwnPropertyDescriptor(g, "name")!;
console.log(nd.value, nd.writable, nd.enumerable, nd.configurable);
Object.defineProperty(g, "length", { value: 7 });
console.log(g.length, Object.getOwnPropertyDescriptor(g, "length")!.writable);
// a function's length used the way libraries do (arity dispatch)
const handlers = [(x: number) => x, (x: number, y: number) => x + y, (x: number, y: number, z: number) => x + y + z];
for (const h of handlers) console.log(h.length, (h as (...a: number[]) => number)(1, 2, 3));
