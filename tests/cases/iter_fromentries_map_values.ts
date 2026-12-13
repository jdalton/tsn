function rec(...srcs: (Record<string, string | null> | undefined)[]): Record<string, string> | undefined {
  const merged = new Map<string, [string, string]>();
  for (const s of srcs) {
    for (const [name, value] of Object.entries(s ?? {})) {
      const n = name.toLowerCase();
      merged.delete(n);
      if (value !== null) merged.set(n, [name, value]);
    }
  }
  return merged.size > 0 ? Object.fromEntries(merged.values()) : undefined;
}
console.log(JSON.stringify(rec({ A: "1", b: "2" }, { a: "3", B: null }, undefined)));
console.log(JSON.stringify(rec()));
// a generator: read to the end at the call, before fromEntries returns
function* pairs(): Generator<[string, number]> {
  console.log("gen start");
  yield ["x", 1];
  yield ["y", 2];
  console.log("gen end");
}
console.log("before");
const o = Object.fromEntries(pairs());
console.log("after", JSON.stringify(o));
const m = new Map<string, number>([["p", 1], ["q", 2]]);
console.log(JSON.stringify(Object.fromEntries(m.entries())));
