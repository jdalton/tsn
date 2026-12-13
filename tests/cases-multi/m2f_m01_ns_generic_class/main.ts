// pi's virtual-modules.ts `{ "typebox/compile": bundledTypeboxCompile }`: a namespace object holding a generic class (every type
// parameter defaulted) as a value, stored in a Record<string, unknown>. Refused before: TSN2003 using generic class Validator itself
// as a value.
import * as compile from "./compile.ts";

const MODULES: Record<string, unknown> = {
  "typebox/compile": compile,
  other: 1,
};
console.log(Object.keys(MODULES).join(","));
const c = MODULES["typebox/compile"] as typeof compile;
console.log(typeof c.Validator, typeof c.Compile, c === MODULES["typebox/compile"]);
const v = c.Compile({ type: "number" });
console.log(v.Check(1), v.Check("x"));
const w = new compile.Validator({}, { type: "string" });
console.log(w.Check("s"), w instanceof c.Validator, v instanceof compile.Validator);
