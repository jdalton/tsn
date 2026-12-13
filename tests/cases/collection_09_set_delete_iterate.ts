// Test Set.delete and for-of insertion order: enable/disable feature switches per config line; re-added items move to the end.
interface Feature {
  name: string;
  enabled: boolean;
}

const rows: Feature[] = [
  { name: "auth", enabled: true },
  { name: "beta", enabled: true },
  { name: "search", enabled: true },
  { name: "beta", enabled: false },
  { name: "billing", enabled: true },
  { name: "search", enabled: false },
  { name: "beta", enabled: true },
  { name: "native", enabled: true },
];

const flags = new Set<string>();
let toggles = 0;
for (const row of rows) {
  if (row.enabled) {
    flags.add(row.name);
  } else {
    const existed = flags.delete(row.name);
    if (existed) toggles++;
  }
}

const enabled: string[] = [];
for (const flag of flags) {
  enabled.push(flag);
}
console.log("enabled " + enabled.join(","));
console.log("size " + flags.size + " toggles " + toggles);

console.log("delete beta " + flags.delete("beta"));
console.log("delete omega " + flags.delete("omega"));
const afterDelete: string[] = [];
for (const flag of flags) {
  afterDelete.push(flag);
}
console.log("after " + afterDelete.join(","));
console.log("has beta " + flags.has("beta") + " has auth " + flags.has("auth"));

flags.add("beta");
flags.delete("auth");
const finalFlags: string[] = [];
for (const flag of flags) {
  finalFlags.push(flag);
}
console.log("final " + finalFlags.join(","));
console.log("final size " + flags.size + " first " + finalFlags[0] + " last " + finalFlags[finalFlags.length - 1]);
