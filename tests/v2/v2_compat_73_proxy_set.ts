// [[Set]] must reject a read-only target before looking up any receiver trap.
let calls = 0;
const receiver = new Proxy({}, {
  getOwnPropertyDescriptor() { calls++; return undefined; },
  defineProperty() { calls++; return true; }
});
const a = Object.freeze([1]);
console.log(Reflect.set(a, "0", 2, receiver), Reflect.set(a, "length", 0, receiver), calls);
console.log(Reflect.set(function f() {}, "name", 2, receiver), calls);
console.log(Reflect.set(Object.seal([1]), "0", 2, receiver), calls);

function check(f: () => unknown) {
  try { console.log("returned", f()); }
  catch (e: any) { console.log(e.name, e.message); }
}
const s = Symbol("id");
const reject: any = new Proxy({}, { set() { return false; } });
check(() => { "use strict"; reject[s] = 2; });
const locked: any = new Proxy(Object.freeze({ [s]: 0 }), {});
check(() => { "use strict"; locked[s] = 2; });
const key = { [Symbol.toPrimitive]() { return s; } } as any;
const target: any = {};
check(() => Reflect.set({}, key, 3, new Proxy(target, { defineProperty: Reflect.defineProperty })));
console.log(target[s]);

// A truthy set result triggers [[GetOwnProperty]] on the updated target, including proxy targets.
const changing = new Proxy({}, {
  set(t, k, v, r) { return Reflect.defineProperty(r, k, { get() { return 1; }, configurable: false }); },
  defineProperty: Reflect.defineProperty
});
check(() => Reflect.set(changing, "x", 2));
const accept = { set() { return true; } };
const fixed = new Proxy(Object.freeze({ [s]: 0, n: NaN }), accept);
check(() => Reflect.set(fixed, s, -0));
check(() => Reflect.set(fixed, "n", NaN));
const inner = new Proxy({}, {
  getOwnPropertyDescriptor(t, k) { console.log("inner", k === s); throw new RangeError("descriptor"); }
});
check(() => Reflect.set(new Proxy(inner, accept), s, 2));
check(() => Reflect.set(new Proxy(inner, { set() { return false; } }), s, 2));
check(() => Reflect.defineProperty(new Proxy(inner, { defineProperty() { return true; } }), s, {}));

// Check the result type first, then target descriptor, extensibility, and only then descriptor fields.
const nested = new Proxy({}, {
  getOwnPropertyDescriptor() { console.log("target"); return undefined; },
  isExtensible() { throw new RangeError("extensible"); }
});
check(() => Reflect.getOwnPropertyDescriptor(new Proxy(nested, { getOwnPropertyDescriptor() { return 1 as any; } }), s));
check(() => Reflect.getOwnPropertyDescriptor(new Proxy(nested, {
  getOwnPropertyDescriptor() { return { get value() { throw new SyntaxError("too late"); } }; }
}), s));
const pair = Proxy.revocable({}, { isExtensible() { pair.revoke(); return true; } });
check(() => Reflect.defineProperty(new Proxy(pair.proxy, { defineProperty() { return true; } }), s, {}));
check(() => Reflect.set(new Proxy({}, { defineProperty: 1 as any }), s, 1));
check(() => Reflect.getOwnPropertyDescriptor(new Proxy({}, {
  getOwnPropertyDescriptor() {
    return { get: { toString() { console.log("unexpected conversion"); throw new Error(); } } as any };
  }
}), s));

// Both bulk operations take one snapshot of all keys, including symbols in trap order.
const props = new Proxy({ x: { value: 1 }, [s]: { value: 2 } }, {
  get ownKeys() { console.log("keys"); return () => [s, "x"]; },
  getOwnPropertyDescriptor(t, k) { console.log("desc", String(k)); return Reflect.getOwnPropertyDescriptor(t, k); }
});
const descriptors: any = Object.getOwnPropertyDescriptors(props);
console.log(descriptors.x.value.value, descriptors[s].value.value);
const dst: any = new Proxy({}, {
  defineProperty(t, k, d) { console.log("define", String(k)); return Reflect.defineProperty(t, k, d); }
});
Object.defineProperties(dst, props);
console.log(dst.x, dst[s]);
check(() => Object.defineProperties(dst, { get bad() { throw new RangeError("bad"); } } as any));
