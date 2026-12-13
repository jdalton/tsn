export {};
// sample objects flowing into a wider element type, keys enumerated and output as JSON. v1 needed open structs (ostruct.rs) and a
// dictionary fallback; v1's build 7 still stopped here.
type HumanInfo = { name: string; role?: string; description?: string; [k: string]: unknown };
type Members = { channel: string; humans: HumanInfo[] };
const sampleHuman = { name: "alice", role: "admin", description: "ops", joined: "2026-01-01" };
const data: Members = { channel: "general", humans: [sampleHuman, { name: "bob" }] };
for (const h of data.humans) console.log(h.name, h.role ?? "-", Object.keys(h).join(","), JSON.stringify(h));
const decoded = JSON.parse('{"name":"carol","ref":"#1","id":7}') as HumanInfo;
console.log(Object.keys(decoded).join(","), decoded.ref, JSON.stringify({ ...decoded, role: "member" }));
