// fs.readSync at the end of a file: the count read (5, then 0), not the requested length (rt __tsn_pread kept length / byteLength stale).
import { closeSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
const dir = mkdtempSync(path.join(os.tmpdir(), "tsn-rsync-"));
const f = path.join(dir, "a.txt");
writeFileSync(f, "hello");
const fd = openSync(f, "r+");
const b = Buffer.alloc(16);
const n = readSync(fd, b, 0, 16, null);
const m = readSync(fd, b, 0, 16, null);
console.log(n, m, JSON.stringify(Buffer.concat([b.subarray(0, n)], n).toString()));
closeSync(fd);
rmSync(dir, { recursive: true, force: true });
