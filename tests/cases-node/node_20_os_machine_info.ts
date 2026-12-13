// Test os.hostname / arch / release etc.: make a one-line diagnostic summary (content varies by machine, so check only properties).
import { hostname, arch, release, version, machine, availableParallelism, platform, type } from "os";

const host = hostname();
console.log(host.length > 0, host.indexOf("/") === -1, host.trim() === host);
console.log(arch() === process.arch, release().length > 0, version().length > 0, machine().length > 0);
const cores = availableParallelism();
console.log(cores >= 1, Number.isInteger(cores));
const summary = platform() + "/" + type() + "/" + (cores > 0 ? "multi-ok" : "none");
console.log(summary);
const parts = release().split(".");
console.log(parts.length >= 2, Number(parts[0]) >= 2);
