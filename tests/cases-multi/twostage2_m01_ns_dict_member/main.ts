// A module namespace held as a value (pi's virtual-modules.ts: `{ "@earendil-works/pi-tui": bundledPiTui }`) whose module re-exports
// `const KB = { … } as const satisfies Record<string, Def>` (pi-tui's TUI_KEYBINDINGS): the variable is stored as the satisfies
// dictionary (codegen/satrec.rs), and the namespace object's member must be that same dictionary (TSN2011 before: the namespace
// struct took the field from the literal's own type, a dictionary of dynamic values).
import * as K from "./index.ts";

export const MODULES: Record<string, unknown> = { keys: K };
const k = MODULES["keys"] as typeof K;
console.log(k.mgr.keys("a.pick").join(","), k.mgr.keys("a.up").join(","));
console.log(Object.keys(k.KB).join(","), k.KB["a.up"].description, k.mgr.def("a.none").description);
console.log(MODULES["keys"] === K, k.KB === K.KB, K.KB["a.pick"].defaultKeys.length);
console.log(k.mgr.def("a.up") === K.KB["a.up"]);
// a dictionary of the same value representation that is written after it is shared: copying KB into another representation
// would not be safe, so before the fix the namespace member was refused (TSN2011)
function addTo(d: K.Defs, id: string, key: string): void {
	d[id] = { defaultKeys: key };
}
const extra: K.Defs = {};
const m2 = new K.Mgr(extra);
addTo(extra, "b.z", "z");
console.log(m2.def("b.z").defaultKeys, Object.keys(extra).length);
