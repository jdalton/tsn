// tsn-env: TSN2_CLOSED_COUNT=1
// opt seal: every way of writing to a built-in the compiler does not see is caught (count mode lists them at exit);
// a key a constructor / namespace object does not have is the program's to add, change and delete (zz1 ... zz11 on Math,
// JSON, String: not listed), on a prototype it is caught
export {};
function pick(n: string): any { return (globalThis as any)[n]; }
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
const M = pick(dyn("Math")), A = pick(dyn("Array")), S = pick(dyn("String")), O = pick(dyn("Object")), R = pick(dyn("Reflect")), J = pick(dyn("JSON"));
const sym = Symbol("zs");
const tryit = (name: string, f: () => void) => { try { f(); } catch (e) { console.log(name, "threw", (e as Error).constructor.name); } };
tryit("idx", () => { A.prototype[5] = 1; });
tryit("len", () => { A.prototype.length = 7; });
tryit("push", () => { A.prototype.push(1); });   // (the generic steps on Array.prototype: an add and a set of length)
tryit("sym", () => { S.prototype[sym] = 1; });
tryit("newkey", () => { M[dyn("zz1")] = 1; });
tryit("oldkey", () => { M[dyn("max")] = M.max; });
tryit("named", () => { J.zz2 = 1; });
tryit("fnkey", () => { S[dyn("zz3")] = 1; });
tryit("define", () => { O.defineProperty(S.prototype, dyn("zz4"), { value: 1, configurable: true }); });
tryit("defineold", () => { O.defineProperty(M, dyn("min"), { value: M.min, writable: true, configurable: true }); });
tryit("defineProps", () => { O.defineProperties(M, { [dyn("zz5")]: { value: 1, configurable: true } }); });
tryit("rset", () => { R.set(M, dyn("zz6"), 1); });
tryit("rdef", () => { R.defineProperty(J, dyn("zz7"), { value: 1, configurable: true }); });
tryit("rdel", () => { R.deleteProperty(M, dyn("zz1")); });
tryit("del", () => { delete M[dyn("zz6")]; });
tryit("delnamed", () => { delete J.zz2; });
tryit("assign", () => { O.assign(M, { zz8: 1 }); });
tryit("setproto", () => { O.setPrototypeOf(pick(dyn("WeakMap")).prototype, {}); });
tryit("dunder", () => { pick(dyn("WeakSet")).prototype.__proto__ = {}; });
tryit("defgetter", () => { S.prototype.__defineGetter__(dyn("zz9"), () => 1); });
tryit("proxy", () => { new Proxy(M, {})[dyn("zz10")] = 1; });
tryit("rsetrecv", () => { R.set({}, dyn("zz11"), 1, M); });
tryit("prevext", () => { O.preventExtensions(J); J[dyn("parse")] = J.parse; });
tryit("freeze", () => { O.freeze(pick(dyn("DataView")).prototype); });
tryit("fill", () => { A.prototype.fill.call(A.prototype, 0); });
tryit("symiter", () => { A.prototype[Symbol.iterator] = A.prototype[Symbol.iterator]; });
// allowed: objects that only inherit from a built-in, the program's own classes
const child = O.create(M); child.zz = 1; child.max = 2;
const sp = O.create(S.prototype); sp.at = 3; sp[sym] = 4;
class Mine extends Array<number> {}
(Mine.prototype as any).zz = 5; (Mine as any).zz = 6;
console.log(child.zz, child.max, sp.at, sp[sym], (Mine.prototype as any).zz, (Mine as any).zz, typeof M.max, typeof "x".at);
//= freeze threw TypeError
//= 1 2 3 4 5 6 function function
//= tsn: sealed write: Array.prototype.5 (add) x1
//= tsn: sealed write: Array.prototype.length (add) x1
//= tsn: sealed write: Array.prototype.7 (add) x1
//= tsn: sealed write: Array.prototype.length (set) x1
//= tsn: sealed write: String.prototype.zs (add) x1
//= tsn: sealed write: Math.max (set) x1
//= tsn: sealed write: String.prototype.zz4 (add) x1
//= tsn: sealed write: Math.min (define) x1
//= tsn: sealed write: WeakMap.prototype.[[Prototype]] (setPrototypeOf) x1
//= tsn: sealed write: WeakSet.prototype.[[Prototype]] (setPrototypeOf) x1
//= tsn: sealed write: String.prototype.zz9 (add) x1
//= tsn: sealed write: JSON.parse (set) x1
//= tsn: sealed write: Array.prototype.0 (add) x1
//= tsn: sealed write: Array.prototype.1 (add) x1
//= tsn: sealed write: Array.prototype.2 (add) x1
//= tsn: sealed write: Array.prototype.3 (add) x1
//= tsn: sealed write: Array.prototype.4 (add) x1
//= tsn: sealed write: Array.prototype.5 (set) x1
//= tsn: sealed write: Array.prototype.6 (add) x1
//= tsn: sealed write: Array.prototype.7 (set) x1
//= tsn: sealed write: Array.prototype.Symbol.iterator (set) x1
