// Object types whose property names are not identifiers (request headers like { "Content-Type": ... }): represented as a dictionary, with reads/writes, in, iteration, JSON, and spread all matching Node
interface H { "a-b"?: string; "Content-Type"?: string; x?: string }
const h: H = { "a-b": "x", x: "y" };
console.log(h["a-b"], h.x, h["Content-Type"], Object.keys(h).join(","), JSON.stringify(h));
h["Content-Type"] = "text/plain";
console.log(JSON.stringify(h), "a-b" in h, "zz" in h);
const m = { "x-n": 1, "y": "s", z: true };
console.log(m["x-n"] + 1, m.y.length, m.z, JSON.stringify(m));
for (const [k, v] of Object.entries(m)) console.log(k, typeof v, v);
const hd = { Authorization: "Bearer k", "Content-Type": "application/json" };
const all: Record<string, string> = { ...hd, extra: "1" };
console.log(JSON.stringify(all));
function f(o: { "a b": number }): number { return o["a b"] * 2; }
console.log(f({ "a b": 21 }));
