export {};
// `<const Core extends Record<string, Route>>` that spreads it and returns it with more keys; identity of the route objects is
// kept (same objects on both sides). v1 needed a dictionary representation change across passes (grporder.rs).
type Route = { key: string; path: string; client: { resource: string; method: string } };
const core = {
  "a.list": { key: "a.list", path: "/a", client: { resource: "a", method: "list" } },
  "a.send": { key: "a.send", path: "/a/s", client: { resource: "a", method: "send" } },
} as const satisfies Record<string, Route>;
function merge<const Core extends Record<string, Route>>(c: Core, extra: Record<string, Route>): Core {
  const merged: Record<string, Route> = { ...c };
  for (const [k, r] of Object.entries(extra)) {
    if (Object.hasOwn(merged, k)) throw new Error(`dup ${k}`);
    merged[k] = r;
  }
  return merged as Core;
}
const all = merge(core, { "b.get": { key: "b.get", path: "/b", client: { resource: "b", method: "get" } } });
console.log(Object.keys(all).join(","), all["a.list"] === core["a.list"], (all as Record<string, Route>)["b.get"].path);
try {
  merge(core, { "a.send": core["a.send"] });
} catch (e) {
  console.log((e as Error).message);
}
