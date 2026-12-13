// Test statSync's throwIfNoEntry: false: get undefined instead of throwing when the file is missing, for "read if present, create if absent".
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-38-"));

function sizeOrMinusOne(p: string): number {
  const st = fs.statSync(p, { throwIfNoEntry: false });
  if (st === undefined) return -1;
  return st.isDirectory() ? 0 : st.size;
}

function ensureCounter(p: string): number {
  const st = fs.statSync(p, { throwIfNoEntry: false });
  let n = 0;
  if (st !== undefined && st.isFile()) n = Number(fs.readFileSync(p, "utf8"));
  fs.writeFileSync(p, String(n + 1));
  return n + 1;
}

const counter = path.join(root, "counter");
console.log(sizeOrMinusOne(counter));
console.log(ensureCounter(counter), ensureCounter(counter), ensureCounter(counter));
console.log(sizeOrMinusOne(counter), sizeOrMinusOne(root), sizeOrMinusOne(path.join(counter, "below")));
const l = fs.lstatSync(path.join(root, "nope"), { throwIfNoEntry: false });
console.log(l === undefined);
const present = fs.lstatSync(counter, { throwIfNoEntry: false });
if (present) console.log(present.isFile(), present.size);
let threw = false;
try {
  fs.lstatSync(path.join(counter, "below"), { throwIfNoEntry: false });
} catch (e) {
  threw = true;
  console.log((e as NodeJS.ErrnoException).code);
}
console.log(threw);
fs.rmSync(root, { recursive: true });
