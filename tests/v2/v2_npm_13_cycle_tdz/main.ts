export {};
// Reads of another module's let / const / class bindings through an import cycle before they are initialized: Node
// throws ReferenceError (direct import binding, static ns.x, the namespace object's [[Get]]); afterwards they are live.
import * as self from "./main.ts";
import { early, viaNs, viaObj, run } from "./b.ts";

function describe(m: { LIMIT: number }): string {
  return "limit:" + String(m.LIMIT);
}
let first = "";
try {
  first = describe(self);
} catch (e) {
  first = (e as Error).name + ": " + (e as Error).message;
}
export const LIMIT = 10;
export let counter = 1, twice = counter * 2;
export class Box { v = LIMIT; }
console.log(first, describe(self));
console.log(early, viaNs, viaObj);
console.log(run());
