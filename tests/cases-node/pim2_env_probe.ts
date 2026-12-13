// pi's coding-agent/src/core/extensions/loader.ts: whether it runs as a Node single-executable application. Compile-time facts
// about Node 24 (src/codegen/envprobe.rs): "sea" is not a key of process.features, and node:sea's isSea() is false.
const isNodeSeaBinary =
  ("sea" in process.features && process.features.sea === true) ||
  process.getBuiltinModule("node:sea")?.isSea() === true;
console.log(isNodeSeaBinary, "tls" in process.features, "nope" in process.features);
const embedded = isNodeSeaBinary || process.argv.length > 99;
console.log(embedded);
