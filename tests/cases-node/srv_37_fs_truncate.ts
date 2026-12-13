// `{ appendFileSync, writeFileSync, statSync, truncateSync, readdirSync, rmSync }`; the fields here are plain function types:
// `typeof truncateSync` fields need URLSearchParams in PathLike's URL, a separate gap).
import { appendFileSync, mkdtempSync, openSync, closeSync, ftruncateSync, readFileSync, rmSync, statSync, truncateSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

interface Ops { truncateSync: (p: string, len?: number) => void; appendFileSync: (p: string, data: string) => void }
const ops: Ops = { truncateSync, appendFileSync };
const dir = mkdtempSync(path.join(os.tmpdir(), "tsn-trunc-"));
const f = path.join(dir, "a.txt");
writeFileSync(f, "hello world");
truncateSync(f, 5);
console.log(JSON.stringify(readFileSync(f, "utf8")));
ops.appendFileSync(f, "!");
ops.truncateSync(f, 3);
console.log(JSON.stringify(readFileSync(f, "utf8")), statSync(f).size);
ops.truncateSync(f);
console.log(statSync(f).size);
const fd = openSync(f, "r+");
writeFileSync(fd, "abcdef");
ftruncateSync(fd, 2);
closeSync(fd);
console.log(JSON.stringify(readFileSync(f, "utf8")));
try {
  truncateSync(path.join(dir, "missing.txt"));
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.code, err.syscall, err.message.replace(dir, "<dir>"));
}
rmSync(dir, { recursive: true, force: true });
