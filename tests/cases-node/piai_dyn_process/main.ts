// The global `process` used at a module's top level, while lib/node's process module is otherwise reached only through a lazily
// imported module (pi: tests/piai/common.ts's `process.env.PIAI_PORT` with providers loaded by import()). process must be initialized
// before the top level runs.
const home = process.env.HOME === undefined ? "no HOME" : "HOME set";
console.log(home, typeof process.env.PATH, typeof import.meta.url); // import.meta: run-node.sh then checks it as an ES module
async function main(): Promise<void> {
  const m = await import("./impl.ts");
  console.log(m.who());
}
main().then(() => console.log("done"));
