// guard is `isSea() || import.meta.url === pathToFileURL(process.argv[1]).href`). Expected output in the .expect file: under
// `node main.ts` isSea() is false.
import { isSea } from "node:sea";
import * as sea from "node:sea";

function isSeaEntry(): boolean {
  try {
    return isSea();
  } catch {
    return false;
  }
}
console.log(isSeaEntry(), sea.isSea());
console.log(process.argv[1] === process.execPath, process.argv.slice(2).length);
