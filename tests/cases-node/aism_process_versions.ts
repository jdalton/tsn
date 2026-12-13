// process.versions read as a value (pi's identity.ts runtimeDescription): a tsn program behaves as Node v24.21.0
function runtimeDescription(): string | undefined {
  if (typeof process === "undefined") return undefined;
  const versions = process.versions;
  if (versions?.bun) return `bun/${versions.bun}`;
  if (versions?.node) return `node/${process.version}`;
  return undefined;
}
// version strings are not printed: the reference Node may be another 24.x than the v24.21.0 tsn behaves as
console.log(runtimeDescription()?.startsWith("node/v24."));
const v = process.versions;
console.log(typeof v, v.node.startsWith("24."), v.bun, v["deno"]);
console.log(process.versions.node === process.version.slice(1));
console.log("node" in v, "bun" in v, Object.keys(v).includes("v8"));
const major = Number(process.versions.node.split(".")[0]);
console.log(major >= 20);
// @types/node declares http_parser, which Node 24 does not have: absent, undefined, falsy
console.log(v.http_parser, process.versions.http_parser ? "has http_parser" : "no http_parser", typeof process.versions.http_parser);
console.log(JSON.stringify(process.versions) === JSON.stringify(v), Object.keys(process.versions).length > 10);
console.log(process.versions.v8.length > 0, v.nghttp3 === "" || typeof v.nghttp3 === "string");
