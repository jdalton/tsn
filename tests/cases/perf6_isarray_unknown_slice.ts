// Array.isArray narrowing of an unknown that holds a string[] from an object literal field, then .slice() (superstruct's array coercer)
function co(value: unknown): unknown {
  return Array.isArray(value) ? value.slice() : value;
}
const o = { name: "x", tags: ["a", "b" + 1] };
const c = co(o.tags) as string[];
console.log(c.length, c.join(","), c !== o.tags);
const nums = [1, 2.5, 3];
console.log(JSON.stringify(co(nums)), JSON.stringify(co({ a: 1 })), co("s"));
const objs = [{ k: 1 }, { k: 2 }];
console.log(JSON.stringify(co(objs)));
const u: unknown = o;
if (typeof u === "object" && u !== null) {
  const t = (u as Record<string, unknown>)["tags"];
  console.log(Array.isArray(t) ? t.slice(1).length : -1);
}
// other non-mutating methods through the copy; a callback taking the array argument still sees the original (not via the copy: stops)
const w: unknown = ["x", "yy", "zzz"];
if (Array.isArray(w)) {
  console.log(w.join("-"), w.indexOf("yy"), w.includes("q"), w.at(-1), w.map((s: string) => s.length).join(), w.filter((s: string) => s.length > 1).length);
  console.log(w.some((s: string) => s === "x"), w.every((s: string) => s.length < 4), w.find((s: string) => s.startsWith("z")), w.reduce((a: number, s: string) => a + s.length, 0));
  console.log(w.concat(["q"]).length, w.slice(-2).join("|"));
}
