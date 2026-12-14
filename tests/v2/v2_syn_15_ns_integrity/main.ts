// module namespace objects and design §1.5: never extensible, sealed, not frozen, prototype stays null
import * as ns from "./m.ts";
console.log(Object.isExtensible(ns), Object.isSealed(ns), Object.isFrozen(ns));
console.log(Object.preventExtensions(ns) === ns, Object.seal(ns) === ns, Object.setPrototypeOf(ns, null) === ns);
console.log(Reflect.setPrototypeOf(ns, {}), Reflect.preventExtensions(ns), Object.getPrototypeOf(ns));
// A transparent proxy must not silently drop Symbol.toStringTag. Until the namespace
// supports this symbol, tsn explicitly rejects Reflect.ownKeys at any proxy depth.
const wrapped = new Proxy(ns, {});
for (const value of [ns, wrapped, new Proxy(wrapped, {})]) {
  try { console.log(Reflect.ownKeys(value).includes(Symbol.toStringTag)); }
  catch (e: any) { console.log(e.code === "ERR_TSN_UNSUPPORTED"); }
  console.log(Object.keys(value).join(","));
}
const trapped = new Proxy(wrapped, { ownKeys() { return ["a", "b", Symbol.toStringTag]; } });
console.log(Reflect.ownKeys(trapped).includes(Symbol.toStringTag));
