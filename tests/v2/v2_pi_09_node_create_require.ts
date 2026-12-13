export {};
// A require function made by node:module's createRequire, called with a built-in module's name, returns the same
// exports object as an import / CommonJS require of it (no JavaScript is loaded at run time); its resolve still works.
import { createRequire } from "node:module";
import * as mod from "node:module";
import * as nodeFs from "node:fs";
import nodePath from "node:path";

const require = createRequire(import.meta.url);
const fs = require("fs") as typeof import("fs");
const fs2 = require("node:fs") as typeof import("fs");
const path = require("path") as typeof import("path");
console.log(typeof fs.readFileSync, fs.readFileSync === nodeFs.readFileSync, fs === fs2, path === nodePath);
console.log(path.join("a", "b"), require.resolve("node:os"));
const r2 = mod.createRequire(import.meta.url);
const os = r2("os") as typeof import("os");
console.log(typeof os.platform(), os === (require("node:os") as unknown));
function late(): void {
  const events = r3("events") as typeof import("events");
  console.log(typeof events, typeof events.EventEmitter);
}
const r3 = createRequire("/tmp/x.js");
late();
try {
  createRequire("relative/path");
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
