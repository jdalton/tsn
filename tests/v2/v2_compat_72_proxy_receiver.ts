// OrdinarySetWithOwnDescriptor must ask the receiver about its property before defining it.
const target: any = { x: 0 };
const sym = Symbol("key");
const handler: ProxyHandler<any> = {
  getOwnPropertyDescriptor(t, k) {
    console.log("getOwn", this === handler, k === sym ? "symbol" : k);
    return Reflect.getOwnPropertyDescriptor(t, k);
  },
  defineProperty(t, k, d) {
    console.log("define", this === handler, k === sym ? "symbol" : k, Object.keys(d).join(), d.value);
    return Reflect.defineProperty(t, k, d);
  }
};
const p = new Proxy(target, handler);
p.x = 1;
console.log(Reflect.set({}, sym, 2, p), target.x, target[sym]);
console.log(JSON.stringify(Object.getOwnPropertyDescriptor(target, sym)));
console.log(Object.defineProperty(p, "y", { get() { return 3; }, configurable: true }) === p, target.y);
console.log(Reflect.set({}, "y", 4, p)); // accessor on receiver, no define
console.log(Reflect.set(new Proxy(p, {}), "x", 5), target.x);
const forwarded = new Proxy(target, {
  set: Reflect.set,
  getOwnPropertyDescriptor: Reflect.getOwnPropertyDescriptor,
  defineProperty: Reflect.defineProperty
});
console.log(Reflect.set(forwarded, "z", 6), target.z);

// Each trap may be absent. A successful trap need not modify its target.
const virtual = new Proxy(target, {
  getOwnPropertyDescriptor() { return { writable: false, configurable: true }; }
});
console.log(Reflect.set(virtual, "x", 6), target.x);
const accept = { defineProperty() { return true; } };
console.log(Reflect.set(new Proxy(target, accept), "x", 7), target.x);
let lookups = 0;
const reject = new Proxy(target, {
  get set() { lookups++; return undefined; },
  defineProperty() { return false; }
});
console.log(Reflect.set(reject, "x", 8), Reflect.defineProperty(reject, "x", { value: 8 }), target.x);

function check(f: () => unknown) {
  try { console.log("returned", f()); } catch (e: any) { console.log("caught", e.name, e.message); }
}
check(() => { "use strict"; reject.x = 9; });
console.log("set lookups", lookups);
check(() => { "use strict"; virtual.x = 9; });
check(() => Object.defineProperty(reject, sym, { value: 9 }));
check(() => Reflect.set(new Proxy({}, { getOwnPropertyDescriptor() { throw new RangeError("getOwn"); } }), "x", 1));
check(() => Reflect.set(new Proxy({}, { defineProperty() { throw new SyntaxError("define"); } }), "x", 1));

// Check the target *after* the trap, even for Reflect operations.
const locked = Object.defineProperty({}, "x", { value: 1, writable: true });
check(() => Reflect.defineProperty(new Proxy(locked, accept), "x", { writable: false }));
check(() => Reflect.defineProperty(new Proxy({}, accept), "x", { configurable: false }));
check(() => Reflect.set(new Proxy(Object.preventExtensions({}), accept), "x", 1));
check(() => Reflect.set(new Proxy(locked, { getOwnPropertyDescriptor() { return undefined; } }), "x", 1));
check(() => Reflect.set(new Proxy(locked, { getOwnPropertyDescriptor() { return { writable: false }; } }), "x", 1));
check(() => Reflect.set(new Proxy({}, { getOwnPropertyDescriptor() { return { writable: true }; } }), "x", 1));
console.log(Reflect.defineProperty(new Proxy(locked, handler), "x", { writable: false }));
check(() => Reflect.defineProperty(new Proxy(locked, accept), "x", { value: 2 }));
console.log(Reflect.defineProperty(new Proxy(locked, accept), "x", { value: 1 }));
const accessor = Object.defineProperty({}, "x", { get() { return 1; } });
check(() => Reflect.defineProperty(new Proxy(accessor, accept), "x", { get() { return 1; } }));
