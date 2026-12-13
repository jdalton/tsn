// A Node built-in function with a rest parameter used as a value (pi's env-api-keys.ts keeps `join` from node:path in a variable
// and calls `_join(_homedir(), ".config", "gcloud", ...)`): the call through the value packs the arguments into the rest array.
import { join } from "node:path";

let _join: typeof join | null = null;
_join = join;
const j: (...paths: string[]) => string = join;
if (_join) console.log(_join("/", "a", "b"), _join("x"), _join());
console.log(j("/root", "..", "etc"), [["p", "q"]].map((xs) => j(...xs)).join(","));
