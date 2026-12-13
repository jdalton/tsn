// Test importing process as a module: import process from "node:process" and by-name import.
import process from "node:process";
import { argv, env, cwd, platform, pid } from "process";

console.log(argv.length === process.argv.length, platform === process.platform, pid === process.pid);
console.log(cwd() === process.cwd());
env.TSN_TEST_SHARED = "yes";
console.log(process.env.TSN_TEST_SHARED, env.TSN_TEST_SHARED === process.env.TSN_TEST_SHARED);
const names: string[] = [];
for (const a of argv.slice(2)) names.push(a.toUpperCase());
console.log(names.length);
process.stdout.write(platform + "\n");
