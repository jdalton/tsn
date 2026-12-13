// Only @types/node is Node's built-ins (implemented by lib/node); any other @types/<pkg> declares the package <pkg>, so its
// method-bearing interfaces are dynamic values like those of a package shipping its own .d.ts (codegen/barepkg.rs), and the code
// using the package compiles to TsnUnsupportedError where it runs. Was: "objects with methods are not supported yet: Pack".
import { pack, type Pack, type Headers } from "fake-tarlike";

function writeEntry(p: Pack, header: Headers): void {
  p.entry(header);
}

function bundle(names: string[]): string {
  const p = pack();
  for (const name of names) writeEntry(p, { name });
  return p.finalize();
}

console.log("start");
if (process.argv.includes("--tar")) console.log(bundle(["a", "b"]));
console.log("done");
