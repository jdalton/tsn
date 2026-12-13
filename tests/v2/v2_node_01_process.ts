export {};
import process2, { platform, cwd, argv } from "node:process";
import * as proc from "process";

console.log(process.platform, platform, proc.platform, process2.platform);
console.log(typeof process.pid, process.pid > 0, process.ppid > 0);
console.log(process.cwd() === cwd(), proc.cwd() === process2.cwd(), cwd().length > 0);
console.log(argv.length, process.argv.length, typeof process.argv[0]);
console.log(typeof process.env.HOME, process.env.TSN_NO_SUCH_VAR);
process.stdout.write("out: " + 1 + "\n");
const t = process.hrtime();
console.log(t.length, typeof t[0], typeof t[1]);
const d = process.hrtime(t);
console.log(d[0] >= 0, d[1] >= 0);
console.log(process.uptime() >= 0, process.version.length > 0, typeof process.arch);
console.log(process.getuid!() === process.geteuid!(), process.stdout.isTTY === process.stdout.isTTY);
process.exit(3);
console.log("not reached");
