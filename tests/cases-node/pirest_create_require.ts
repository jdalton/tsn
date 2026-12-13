// pi's coding-agent/src/utils/photon.ts: `const require = createRequire(import.meta.url); const fs = require("fs") as typeof import("fs");`.
// A constant built-in specifier is a static import of that module; the value is the module object (the same object for every require),
// its member calls are the module's functions, other member reads are dynamic reads.
import { createRequire } from "module";
import * as nodePath from "node:path";
const require = createRequire(import.meta.url);
const fs = require("fs") as typeof import("fs");
const os2 = require("node:" + "os") as typeof import("os");
console.log(fs.existsSync("/"), fs.existsSync("/definitely/not/here"), typeof fs.readFileSync, typeof fs.existsSync);
fs.writeFileSync("/tmp/pirest_create_require.txt", "abc");
console.log(fs.readFileSync("/tmp/pirest_create_require.txt", "utf8"), nodePath.join("/a", "b", "..", "c"), os2.EOL.length);
console.log(require("fs") === require("node:fs"), require("os") === require("os"));
const os = createRequire("/tmp/main.js")("os") as typeof import("os");
console.log(typeof os.homedir(), os.EOL === "\n");
