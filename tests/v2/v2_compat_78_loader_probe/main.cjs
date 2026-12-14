const options = { webpack() { throw new Error("not bundled"); }, modules: [1, 2] };
const ids = options.webpack && typeof require.resolveWeak === "function" ? options.webpack() : options.modules;
console.log(ids.join(","), typeof require.unknownLoader, typeof require.bind);
function local(require) { return typeof require.unknownLoader; }
console.log(local({ unknownLoader: true }));
require("./alias.cjs");
