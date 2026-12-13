export {};
// process.getBuiltinModule reached at run time (the name is not a literal at the call): the exports objects of the
// built-in modules in the program, undefined for other names
import * as util from "node:util";
import * as nodeFs from "node:fs";

const desc = Object.getOwnPropertyDescriptor(process, "getBuiltinModule")!;
const load = desc.value as (id: string) => unknown;
const names = ["node:util", "util", "fs", "node:fs", "nope", "node:nope", "sea"];
for (const n of names) {
  const m = Reflect.apply(load, process, [n]) as Record<string, unknown> | undefined;
  console.log(n, typeof m);
}
const u = Reflect.apply(load, process, ["node:util"]) as typeof util;
console.log(u.format === util.format, typeof u.types.isProxy);
const f = Reflect.apply(load, process, ["fs"]) as typeof nodeFs;
console.log(f.readFileSync === nodeFs.readFileSync);
try {
  Reflect.apply(load, process, [42]);
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
