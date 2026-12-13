// `export default <namespace import>` (typebox 1.3.27's index modules): the default import is the module namespace object.
import G from "./guard_index.ts";
import { Guard } from "./guard_index.ts";
import * as Direct from "./guard.ts";

console.log(G.IsString("a"), G.IsString(1), G.Version, Guard.Version);
console.log(G === Guard, G === Direct, Object.keys(G).join(","));
function use(ns: typeof Direct): number {
  return ns.IsString("x") ? ns.Version : 0;
}
console.log(use(G), use(Guard));
