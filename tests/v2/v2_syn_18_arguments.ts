export {};
// the arguments object (unmapped: module code is strict)
function f(a: number, b?: string) {
  console.log(arguments, arguments.length, Object.prototype.toString.call(arguments), JSON.stringify(arguments));
  console.log(Object.keys(arguments), [...arguments], Array.prototype.slice.call(arguments, 1), Array.from(arguments));
  a = 9;
  console.log(a, arguments[0], typeof arguments, Array.isArray(arguments), Object.keys(arguments).length);
  return b;
}
console.log((f as any)(1, "x", 3));
function g() { console.log(arguments, arguments.length); }
g();
try { (function () { return (arguments as any).callee; })(); } catch (e) { console.log((e as Error).message); }
// an arrow sees the arguments of the enclosing function
function outer(x: number, ...rest: number[]) {
  const sum = () => { let s = 0; for (const v of arguments) s += v; return s; };
  return [x, rest, sum(), arguments.length];
}
console.log(outer(1, 2, 3));
// defaults and destructuring parameters still bind from the argument list
function h(this: unknown, { k }: { k: number }, d = k * 2) { return [k, d, arguments.length, arguments[1]]; }
console.log(h({ k: 4 }), h({ k: 1 }, 7));
// methods, generators and async functions
const o: any = { m() { return arguments.length; }, *gen() { yield* arguments; } };
console.log(o.m(1, 2, 3), [...o.gen(5, 6)]);
class C {
  sum(..._xs: number[]) { let s = 0; for (let i = 0; i < arguments.length; i++) s += arguments[i]; return s; }
  static count() { return arguments.length; }
}
console.log(new C().sum(1, 2, 3, 4), (C.count as any)(1, 2));
async function af(a: number) { await null; return arguments.length + a; }
(af as any)(10, 20).then((v: number) => console.log("async", v));
// forwarding
function fwd(...xs: unknown[]) { return g2.apply(null, arguments as any); }
function g2() { return Array.prototype.join.call(arguments, "-"); }
console.log(fwd(1, 2, 3), fwd());
// a property named arguments is not the object
const p = { arguments: 5 };
console.log(p.arguments);
// constructors (base and derived; super(...arguments))
class Base { args: unknown[]; constructor(a?: number) { this.args = [a, arguments.length, ...arguments]; } }
class Derived extends Base { constructor() { super(...(arguments as any)); const f = () => arguments.length; console.log("derived", f()); } }
console.log(new (Base as any)(1, 2).args, new (Derived as any)(7, 8, 9).args);
