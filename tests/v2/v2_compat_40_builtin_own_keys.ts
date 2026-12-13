// Object.getOwnPropertyNames of built-in constructors, namespaces and prototypes: V8's order (rt/tsn2_v8keys.h, made by
// tools/v2-v8keys.js; the runtime defines them in another order). terser collects these names (propmangle.js find_builtins);
// a built-in constructor's own keys were "not supported". Only objects v2 has all the keys of are listed here.
const list: [string, any][] = [["Object", Object], ["Number", Number], ["Boolean", Boolean], ["Date", Date], ["Map", Map],
  ["WeakMap", WeakMap], ["WeakSet", WeakSet], ["Reflect", Reflect], ["BigInt", BigInt], ["RangeError", RangeError],
  ["TypeError", TypeError], ["AggregateError", AggregateError], ["WeakRef", WeakRef], ["FinalizationRegistry", FinalizationRegistry],
  ["Error.prototype", Error.prototype], ["Symbol.prototype", Symbol.prototype]];
for (const [n, c] of list) {
  console.log(n, JSON.stringify(Object.getOwnPropertyNames(c)));
  if (typeof c === "function" && c.prototype) console.log(n + ".prototype", JSON.stringify(Object.getOwnPropertyNames(c.prototype)));
}
// terser's use: a set of every name, then lookups
const reserved = new Set<string>();
for (const c of [Object, Array, Function, Number, String, Boolean, Error, Math, Date, RegExp, Symbol, JSON, Map, Set, Promise, Reflect]) {
  Object.getOwnPropertyNames(c).forEach((k) => reserved.add(k));
  if ((c as any).prototype) Object.getOwnPropertyNames((c as any).prototype).forEach((k) => reserved.add(k));
}
console.log(["assign", "isArray", "toFixed", "push", "then", "getOwnPropertyNames", "fooBar", "localeCompare", "sqrt"].map((k) => reserved.has(k)).join(" "));
// a user object, a user class and an extended built-in keep their own order
class K { static b = 1; static a = 2; }
console.log(JSON.stringify(Object.getOwnPropertyNames({ z: 1, y: 2 })), JSON.stringify(Object.getOwnPropertyNames(K)));
(Math as any).zz = 1;
console.log(JSON.stringify(Object.getOwnPropertyNames(Math).slice(0, 5)), Object.getOwnPropertyNames(Math).slice(-1)[0]);
// Proxy has no prototype (a read made one: an add to a built-in)
console.log(typeof (Proxy as any).prototype, JSON.stringify(Object.getOwnPropertyNames(Proxy)), "prototype" in Proxy);
