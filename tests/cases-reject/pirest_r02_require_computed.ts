// expect-error: module name computed at runtime
// tsn-types: node
import { createRequire } from "module";
const require = createRequire("/tmp/main.js");
const name = process.argv.length > 5 ? "os" : "fs";
const m = require(name) as typeof import("fs");
console.log(typeof m);
