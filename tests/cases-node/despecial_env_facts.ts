// Compile-time facts about Node 24 used in any form (src/codegen/envprobe.rs, constfold.rs): a feature key Node does not have and a
// process.versions key it does not have read as undefined, node:sea's isSea() is false; comparisons and conditions fold.
const noSea = (process.features as unknown as Record<string, unknown>).sea === undefined;
const seaLoose = (process.features as unknown as Record<string, unknown>).sea != undefined;
console.log(noSea, seaLoose);
if (process.getBuiltinModule("node:sea")?.isSea()) {
  console.log("sea");
} else {
  console.log("not sea");
}
const isBun = process.versions.bun !== undefined;
const notDeno = process.versions.deno == undefined;
console.log(isBun, notDeno, typeof process.versions.someOtherRuntime);
console.log(!(process.features as unknown as Record<string, unknown>).sea, "tls" in process.features && !("nope" in process.features));
