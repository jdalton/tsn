// createRequire require: the static call of node:sea isSea (a tsn binary is a single executable; .expect: under `node main.ts` the
// main guard is true through import.meta.url instead).
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const seaRequire = createRequire(import.meta.url);
function isSeaEntry(): boolean {
  try {
    return (seaRequire("node:sea") as { isSea(): boolean }).isSea();
  } catch {
    return false;
  }
}
const invokedAsMain = isSeaEntry() || (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href);
console.log(invokedAsMain);
