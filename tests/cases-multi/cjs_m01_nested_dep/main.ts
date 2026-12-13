// A package's own bare imports resolve by Node's algorithm to the real sources in node_modules (no lib/npm stub):
// pkg/node_modules first, then node_modules of the directories above; package.json "exports" conditions pick the ESM entry.
import run, { describe } from "./pkg/index.js";
console.log(run(5));
console.log(describe());
