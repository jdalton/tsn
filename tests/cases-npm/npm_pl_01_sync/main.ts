// proper-lockfile stub comparison (sync): lock then unlock, repeated locking reports ELOCKED, stale lock taken over.
import lockfile from "proper-lockfile";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-pl-sync-"));
const f = path.join(root, "file");
fs.writeFileSync(f, "x");

// Lock then unlock
const r1 = lockfile.lockSync(f, { realpath: false });
console.log("lock", fs.existsSync(f + ".lock"));
r1();
console.log("unlock", fs.existsSync(f + ".lock"));

// Repeated locking reports ELOCKED
const r2 = lockfile.lockSync(f, { realpath: false });
try {
  lockfile.lockSync(f, { realpath: false });
  console.log("double no-error");
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log("double", err.code, err.message);
}
r2();

// Stale lock taken over: manually create a lock directory with a very old mtime; lockSync should delete it and start over
fs.mkdirSync(f + ".lock");
fs.utimesSync(f + ".lock", 1, 1);
const r3 = lockfile.lockSync(f, { realpath: false });
console.log("stale", fs.statSync(f + ".lock").mtimeMs > 1600000000000);
r3();
console.log("clean", fs.existsSync(f + ".lock"));
fs.rmSync(root, { recursive: true, force: true });
