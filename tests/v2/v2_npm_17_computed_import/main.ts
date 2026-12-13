/// <reference types="node" />
export {};
// import() with a specifier computed at run time (pi's "variable specifier so bundlers do not follow it"): built-in
// modules the program has load like a literal import(). (Each awaited in turn: the number of ticks Node's loader takes
// is not modelled.)
import { join } from "node:path";
import { existsSync } from "node:fs";
// (only a type import: extra.ts is in the program but runs only when the computed import() loads it)
import type { hello as Hello } from "./extra.ts";
const dynamicImport = (specifier: string): Promise<any> => import(specifier);
const FS = "node:" + "fs";
console.log("before", join("a", "b"), existsSync("/"));
async function main() {
  const fs = await dynamicImport(FS);
  console.log("fs", typeof fs.existsSync, fs.existsSync("/"), fs.existsSync === existsSync);
  const p = await dynamicImport("path");
  console.log("path", p.join("x", "y"), p.join === join, Object.keys(p).includes("default"));
  const o = await dynamicImport({ toString() { return "node:path"; } } as any);
  console.log("obj", o === p);
  const EXTRA = "./extra.ts";
  const ex = await dynamicImport(EXTRA);
  const h: typeof Hello = ex.hello;
  console.log("extra", ex.extra, h(), Object.keys(ex).join(","));
  const byUrl = await dynamicImport(new URL(EXTRA, import.meta.url).href);
  console.log("by url", byUrl === ex);
  const dir = new URL(".", import.meta.url).pathname;
  for (const missing of ["./no-such-module.js", new URL("./nope.mjs", import.meta.url).href]) {
    await dynamicImport(missing).then(() => console.log("loaded?"), (e) => console.log("missing", e.code, String(e.message).split(dir).join("<dir>/"), String(e.url).split(dir).join("<dir>/")));
  }
  const bad = { toString() { throw new TypeError("no string"); } };
  await dynamicImport(bad as any).then(() => console.log("loaded?"), (e) => console.log("rejected", e.name, e.message));
}
main();
const names = ["fs", "node:" + "path", "node:test", "util/types"];
console.log(names.map((x) => import.meta.resolve(x)).join(" "));
console.log("after");
