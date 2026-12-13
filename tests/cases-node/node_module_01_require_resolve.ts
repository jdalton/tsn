// node:module: isBuiltin, builtinModules, createRequire(import.meta.url).resolve(...) (built-in modules, relative paths, packages, not found);
// import.meta.url / filename / dirname. The test directory has node_modules/@types/node (symlink: resolve gives the real path).
import { createRequire, isBuiltin, builtinModules } from "node:module";
import * as path from "node:path";
import { realpathSync } from "node:fs";

console.log(isBuiltin("fs"), isBuiltin("node:fs"), isBuiltin("node:sqlite"), isBuiltin("sqlite"), isBuiltin("lodash"), isBuiltin("fs/promises"));
console.log(builtinModules.includes("path"), builtinModules.includes("node:path"));
console.log(import.meta.url.startsWith("file:///"), import.meta.url.endsWith("/main.ts"), path.basename(import.meta.filename), import.meta.dirname === path.dirname(import.meta.filename));

const require = createRequire(import.meta.url);
console.log(require.resolve("fs"), require.resolve("node:child_process"));
const here = require.resolve("./main.ts");
console.log(here === realpathSync(import.meta.filename));
const pj = require.resolve("@types/node/package.json");
console.log(pj.endsWith("/package.json"), pj.includes("node_modules"), pj === realpathSync(pj));
try {
  require.resolve("definitely-not-installed-pkg");
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log("not found", err.code, err.message.split("\n")[0]);
}
try {
  createRequire(import.meta.filename).resolve("./nope");
} catch (e) {
  console.log("not found", (e as NodeJS.ErrnoException).code);
}
