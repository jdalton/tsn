// A namespace object held as unknown whose module exports `const getModels = getBuiltinModels` (a generic function) that nothing reads by
// name (pi-ai compat.ts, reached from virtual-modules.ts): the const is not stored, and the namespace member read it (gcc: undeclared).
import * as models from "./models.ts";
const MODS: Record<string, unknown> = { "pkg/models": models };
const other: Record<string, unknown> = {};
console.log(Object.keys(MODS["pkg/models"] as object).join(","), models.getProviders()[0], models.getModel("a", "x").id, MODS === other);
