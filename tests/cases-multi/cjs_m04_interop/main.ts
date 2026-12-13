// ES module ↔ CommonJS interop by Node's rules: default = module.exports (also for an exports.x module, and for a
// tsc-compiled module with __esModule, whose `default` property is just a property); named imports of exports.x names;
// a namespace import holds `default` and the named exports. CommonJS requiring a tsc-compiled module sees its `default` and __esModule properties.
import util, { greet, count } from "./lib/util.js";
import * as fnNs from "./lib/fn.js";
import compiled from "./lib/compiled.js";
import user from "./lib/user.js";

console.log(util.greet("a"), greet("b"), count, util.count);
console.log(fnNs.default(5), (fnNs as unknown as { extra: string }).extra);
const c = compiled as unknown as { default: (x: number) => number; helper: string; __esModule: boolean };
console.log(c.default(2), c.helper, c.__esModule);
console.log(user());
