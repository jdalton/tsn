// pi's virtual-modules.ts: typebox's namespace objects (typebox, typebox/compile) stored in a Record<string, unknown>. The
// typebox/compile namespace holds the generic class Validator as a value; Compile returning `new Validator(...) as unknown as Result`
// erases the family first and the class-as-value erases it again on the next retry. Refused before: TSN2003 "using a class itself as
// a value (typeof Validator constructs Validator_g…)" (the family's reserved name was not the one copy that got registered).
import * as bundledTypebox from "typebox";
import * as bundledTypeboxCompile from "typebox/compile";
import { Type } from "typebox";

const VIRTUAL_MODULES: Record<string, unknown> = {
  typebox: bundledTypebox,
  "typebox/compile": bundledTypeboxCompile,
};
console.log(Object.keys(VIRTUAL_MODULES).join(","));
const c = VIRTUAL_MODULES["typebox/compile"] as typeof bundledTypeboxCompile;
console.log(typeof c.Compile, typeof c.Validator, c === bundledTypeboxCompile);
const v = c.Compile(Type.Object({ n: Type.Number() }));
console.log(v.Check({ n: 1 }), v.Check({ n: "x" }), v instanceof c.Validator);
