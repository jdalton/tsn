// When x! is actually undefined: string concatenation and printing must honestly be undefined (not NaN).
interface Svc { name: string; port?: number; label?: string }
const svcs: Svc[] = [{ name: "a", port: 80 }, { name: "b" }];
for (const s of svcs) {
  const port = s.port!;
  console.log(s.name + ":" + port, port === undefined);
  const lab = s.label!;
  console.log("label", lab, lab === undefined ? "none" : lab.length);
}
const m = new Map<string, number>([["x", 1]]);
const hit = m.get("x")!;
const miss = m.get("y")!;
console.log("lookup", hit, miss, "v=" + miss);
// Reading a missing key in a dictionary: honestly undefined.
const counts: Record<string, number> = { a: 1 };
const v = counts["zz"];
console.log("absent", v === undefined, v ?? 0);
const w = counts["a"];
console.log("present", w + 1);
// ?? [] and ?? new Map(): the empty container is built with the left-hand side's type.
const found = "a1b22".match(/\d+/g);
let total = 0;
for (const n of found ?? []) total += Number(n);
const none = "abc".match(/\d+/g);
const list: string[] = none ?? [];
list.push("9");
console.log(total, list.join(","));
function pick(mm: Map<string, string[]> | undefined, fresh: boolean): Map<string, string[]> { return fresh ? new Map() : (mm ?? new Map()); }
const pm = pick(undefined, false);
pm.set("k", ["v1", "v2"]);
console.log(pm.get("k")!.join("|"), pick(pm, false).size, pick(pm, true).size);
