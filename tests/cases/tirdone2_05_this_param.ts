// bugs.md 12-05 (B): a `this: T` parameter is a type annotation, not a C parameter (call and definition agree).
interface Ctx { k: number }
function h(this: Ctx, x: number) { return this.k + x; }
const ctx: Ctx = { k: 5 };
console.log(h.call(ctx, 2));
function plain(this: void, a: number, b = 10) { return a + b; }
console.log(plain(1), plain(1, 2));
const pv = plain;
console.log(pv(3), [1, 2].map((v) => plain(v)).join(","));
// a defaulted parameter before a required one is nullable in C although the type says it is not optional:
// the call's parameter list must line up with the declaration's value parameters, past the `this` parameter
function q(this: void, a = 1, b: number) { return a * 10 + b; }
console.log(q(undefined, 5), q(2, 3));
class K { base = 100; }
function r(this: K, a = 7, b: string) { return this.base + a + b; }
console.log(r.call(new K(), undefined, "z"));
