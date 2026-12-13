// require("…") with a literal specifier inside CommonJS files is a static import of what Node's CommonJS resolution finds:
// extensionless and directory specifiers, a sibling module object (exports.x), a module.exports function, destructuring,
// a JSON file, a package in node_modules (main, and "exports" with the "require" condition), a require inside a function.
import api from "./pkg/index.js";
console.log(api.add(2, 3), api.label(), api.version, api.cond, api.plain(4));
console.log(api.lazy(), api.lazy());
console.log(api.consts());
