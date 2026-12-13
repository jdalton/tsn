export {};
// util.debuglog on a terminal colors the pid and the inspected arguments like console.error, and writes through
// process.stderr.write
//@pty env NODE_DEBUG=foo
import * as util from "node:util";

const dbg = util.debuglog("foo");
const lines: string[] = [];
const orig = process.stderr.write;
(process.stderr as any).write = (s: string): boolean => { lines.push(s); return true; };
dbg("msg %s %d", "a", 1, { k: [1, "v"] }, null);
process.stderr.write = orig;
console.log(JSON.stringify(lines.map((l) => l.split(String(process.pid)).join("PID"))));
console.log("enabled", dbg.enabled);
