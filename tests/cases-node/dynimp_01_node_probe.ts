// pi's env-api-keys.ts / provider-env.ts: a tsn program runs as Node 24, so `typeof process`,
// `process.versions.node` (a non-empty string) and `process.versions.bun` (undefined) are compile-time facts;
// branches they rule out are never generated (the Bun-only `require` below never compiles).
let loaded = "no";
if (typeof process !== "undefined" && (process.versions?.node || process.versions?.bun)) {
  loaded = "yes";
}
console.log("loaded:", loaded);

function check(): boolean {
  const isNode = typeof process !== "undefined" && (process.versions?.node || process.versions?.bun);
  if (!isNode) {
    console.log("browser");
    return false;
  }
  return true;
}
console.log("check:", check());

function bunSandboxEnv(name: string): string | undefined {
  if (typeof process === "undefined" || !process.versions?.bun || Object.keys(process.env).length > 0) {
    return undefined;
  }
  const { readFileSync } = require("node:fs") as {
    readFileSync(path: string, encoding: BufferEncoding): string;
  };
  const data = readFileSync("/proc/self/environ", "utf-8");
  return data.split("\0").find((e) => e.startsWith(name + "="));
}
console.log("bun env:", bunSandboxEnv("HOME"));
console.log(process.versions.node ? "node" : "other", process.versions?.deno ? "deno" : "not deno");
console.log(typeof process === "object", typeof process.versions.node === "string");
