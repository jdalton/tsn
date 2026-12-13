// pi's coding-agent/src/utils/photon.ts takes the fs module object through createRequire and replaces fs.readFileSync on it
// (so that a wasm package finds its file). The module object itself is now a dynamic value (src/codegen/builtinns.rs); the
// call of createRequire's result with a constant built-in specifier is a static import (src/codegen/requirecall.rs).
import { createRequire } from "module";
const require = createRequire("/tmp/main.js");
const fs = require("fs") as typeof import("fs");
console.log(fs.existsSync("/"), typeof fs.readFileSync);
