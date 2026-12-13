export {};
// process.getBuiltinModule("lit"): the built-in module's exports object (the same one require / import give); a
// replaced process.getBuiltinModule is called instead
import * as nodeFs from "node:fs";
import proc from "node:process";

const fs = process.getBuiltinModule("node:fs") as typeof import("fs");
console.log(typeof fs.readFileSync, fs.readFileSync === nodeFs.readFileSync, process.getBuiltinModule("fs") === fs);
const sea = process.getBuiltinModule("node:sea") as { isSea(): boolean } | undefined;
// (isSea() itself: lib/node/sea.ts answers true for a compiled program, Node false for a script)
console.log(typeof sea, typeof sea?.isSea);
const p2 = proc.getBuiltinModule("node:path") as typeof import("path");
console.log(p2.basename("/a/b.txt"));
const orig = process.getBuiltinModule;
let seen = "";
(process as { getBuiltinModule: (id: string) => unknown }).getBuiltinModule = (id: string) => {
  seen = id;
  return 42;
};
console.log(process.getBuiltinModule("node:os"), seen);
(process as { getBuiltinModule: unknown }).getBuiltinModule = orig;
console.log(typeof (process.getBuiltinModule("node:os") as typeof import("os")).platform);
