import { openSync, writeSync, fsyncSync, closeSync, readFileSync, unlinkSync } from "node:fs";
const fd = openSync("/tmp/tsn_node_01_fsync.txt", "w");
writeSync(fd, "hello");
fsyncSync(fd);
closeSync(fd);
console.log(readFileSync("/tmp/tsn_node_01_fsync.txt", "utf8"));
unlinkSync("/tmp/tsn_node_01_fsync.txt");
try { fsyncSync(9999); } catch (e) { console.log((e as NodeJS.ErrnoException).code, (e as Error).message); }
const r = { up: () => process.uptime() };
const u = r.up();
console.log(typeof u, u >= 0 && u < 60);
