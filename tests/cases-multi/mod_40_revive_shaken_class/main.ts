// The IdAllocator class is reached only through an import("...") type: tree shaking cannot see it, but the type is used, so the class must be revived (src/codegen/revive.rs).
import type { Step } from "./step.ts";
export function run(s: Step): number { return s.ids.mint() + s.ids.value; }
const steps: Step[] = [];
for (const s of steps) console.log(run(s));
console.log("loaded");
