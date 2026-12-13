// A namespace object (`import * as ns`) of a module that re-exports a declared class with `export type *` (pi's
// virtual-modules.ts: `{ typebox: bundledTypebox }` into Record<string, unknown>; typebox's EncodeBuilder is only a type):
// the class is not a runtime export, so it is not a key of the namespace object.
import * as tb from "./entry.ts";

const MODULES: Record<string, unknown> = {
	typebox: tb,
	other: 1,
};
const ns = MODULES.typebox as { make: (n: number) => string; VERSION: string; Impl: { VERSION: string; make: (n: number) => string } };
console.log(Object.keys(MODULES).join(","));
console.log(ns.make(4), ns.VERSION);
console.log(ns.Impl.VERSION, ns.Impl.make(5), tb.Impl.make(6));
console.log(MODULES.typebox === MODULES.typebox);
const k: tb.Kind = "a";
console.log(k, tb.make(2));
