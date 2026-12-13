export {};
// fs.Stats' Date getters round the millisecond time (Node's dateFromMs: new Date(Math.round(ms))). utimes with a Date of
// whole milliseconds stores microseconds that are often just below (x.456 s → 455999 µs), so a Date made by truncation is
// one millisecond early: proper-lockfile compared it with the Date it wrote and reported ECOMPROMISED.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-v2-mtime-"));
const f = path.join(root, "file");
fs.writeFileSync(f, "x");
let same = 0;
let n = 0;
for (let ms = 1733620005000; ms < 1733620006000; ms += 7) {
  const d = new Date(ms);
  fs.utimesSync(f, d, d);
  const st = fs.statSync(f);
  n++;
  if (st.mtime.getTime() === ms && st.atime.getTime() === ms) same++;
}
console.log("mtime round trips", same, "of", n);
const d = new Date(1733620005456);
fs.utimesSync(f, d, d);
const st = fs.statSync(f);
console.log(st.mtime.toISOString(), Number.isInteger(st.mtime.getTime()), st.mtimeMs > 1733620005455);
fs.rmSync(root, { recursive: true, force: true });
