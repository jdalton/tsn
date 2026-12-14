// Adapted from Node v24.22.2 test/parallel/test-fs-watch-abort-signal.js (THIRD_PARTY_NOTICES.md).
import { watch, mkdtempSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "watch-abort-"));
for (const mode of ["before", "after", "manual"]) {
  const c = new AbortController();
  if (mode === "before") c.abort();
  const watcher = watch(dir, { signal: c.signal });
  watcher.on("close", () => console.log(mode));
  if (mode === "manual") watcher.close();
  c.abort();
  c.abort();
}
console.log("scheduled");
setImmediate(() => rmdirSync(dir));
