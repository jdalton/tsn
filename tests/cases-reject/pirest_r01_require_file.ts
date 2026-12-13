// expect-error: only Node built-in modules can be required
// tsn-types: node
// createRequire's require can load CommonJS / JavaScript files in Node; a compiled program loads no module at runtime.
import { createRequire } from "module";
const require = createRequire("/tmp/main.js");
const m = require("./helper.js") as { f: () => number };
console.log(m.f());
