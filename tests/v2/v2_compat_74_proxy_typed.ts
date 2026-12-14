// Forwarding a descriptor to a typed array must update the element, including through a proxy.
const t = new Uint8Array(1);
const p = new Proxy(t, { defineProperty: Reflect.defineProperty });
console.log(Reflect.set({}, "0", 7, p), t[0]);
console.log(Reflect.defineProperty(t, "0", { value: 260 }), t[0]);
console.log(Reflect.set(t, "0", 8), t[0]);
console.log(Reflect.set({}, "0", 9, t), t[0]);
for (const k of ["1", "-0", "1.5", "NaN", "01"]) console.log(k, Reflect.set({}, k, 1, p), Object.hasOwn(t, k));
for (const d of [{ writable: false }, { enumerable: false }, { configurable: false }, { get() { return 1; } }, {}])
  console.log(Reflect.defineProperty(p, "0", d));
let count = 0;
const r = new Proxy({}, { defineProperty() { count++; return true; } });
console.log(Reflect.set(t, "1", 3, r), count);
console.log(Reflect.set(t, "0", 3, r), count, t[0]);
try { Object.defineProperty(p, "1", { value: 1 }); } catch (e: any) { console.log(e.message); }
try { Reflect.set({}, "0", { valueOf() { throw new RangeError("value"); } }, p); }
catch (e: any) { console.log(e.name, e.message, t[0]); }
