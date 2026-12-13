// A namespace object reaching a dynamic value whose module exports `const x = genericFn` read by no code (pi's compat.ts
// `export const getModel = getBuiltinModel` in virtual-modules.ts): the field holds the function itself (was an undeclared C variable).
import * as ns from "./a.ts";
const R: Record<string, unknown> = { a: ns };
const m = R.a as any;
console.log(typeof m.thing, typeof m.all, typeof m.keys);
console.log(Object.keys(m).join(","));
console.log(ns.thing("y", "m2"));
