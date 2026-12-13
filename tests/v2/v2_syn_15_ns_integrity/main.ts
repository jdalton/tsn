// module namespace objects and design §1.5: never extensible, sealed, not frozen, prototype stays null
import * as ns from "./m.ts";
console.log(Object.isExtensible(ns), Object.isSealed(ns), Object.isFrozen(ns));
console.log(Object.preventExtensions(ns) === ns, Object.seal(ns) === ns, Object.setPrototypeOf(ns, null) === ns);
console.log(Reflect.setPrototypeOf(ns, {}), Reflect.preventExtensions(ns), Object.getPrototypeOf(ns));
