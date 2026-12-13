// Test implementing intersection and difference with Set: compare the skill coverage of two teams.
function toSet(items: string[]): Set<string> {
  const out = new Set<string>();
  for (const item of items) out.add(item);
  return out;
}

const backend = toSet(["ts", "node", "sql", "redis", "docker", "ts"]);
const frontend = toSet(["ts", "css", "react", "node", "vite", "css"]);

const common: string[] = [];
const onlyBackend: string[] = [];
const onlyFrontend: string[] = [];
for (const skill of backend) {
  if (frontend.has(skill)) {
    common.push(skill);
  } else {
    onlyBackend.push(skill);
  }
}
for (const skill of frontend) {
  if (!backend.has(skill)) onlyFrontend.push(skill);
}

const unionSize = backend.size + frontend.size - common.length;
console.log("backend " + backend.size + " frontend " + frontend.size);
console.log("common " + common.join(",") + " n " + common.length);
console.log("onlyBackend " + onlyBackend.join(","));
console.log("onlyFrontend " + onlyFrontend.join(","));
console.log("union " + unionSize);
console.log("jaccard " + ((common.length / unionSize) * 100).toFixed(1) + "%");

function isSubset(small: Set<string>, big: Set<string>): boolean {
  for (const item of small) {
    if (!big.has(item)) return false;
  }
  return true;
}

const core = toSet(["ts", "sql"]);
const extra = toSet(["ts", "sql", "go"]);
console.log("core subset backend " + isSubset(core, backend));
console.log("extra subset backend " + isSubset(extra, backend));
console.log("frontend subset backend " + isSubset(frontend, backend));
console.log("common covers node " + (common.includes("node") ? "yes" : "no"));
