// pi's virtual-modules.ts: `const VIRTUAL_MODULES = { "pi-ai": piAi, … }` where piAi is a namespace import holding generic functions;
// the namespace object's fields are function values (fvw_ shells) taken by module-init code.
import * as lib from "./lib.ts";
const VIRTUAL_MODULES: Record<string, unknown> = { "pi-lib": lib };
const m = VIRTUAL_MODULES["pi-lib"] as typeof lib;
const p = m.createProvider({ id: "fake", models: ["a", "b"] });
console.log(p.id, p.models.length, p.ready);
console.log(JSON.stringify(m.parseStreamingJson<{ x: number }>('{"x":1')));
console.log(Object.keys(lib).sort().join(","));
