// some with `request: {}` (the empty object literal type) and some with `request: { body: S }`, spread into a dictionary of
// the declared route type whose `request` is `{ params?; query?; body? }`. The routes' identity is observable (compared with ===),
// so they cannot be copied: the `{}` literal must be built as the declared struct with every field absent.
type Schema = { name: string };
type Route = {
  key: string;
  method: string;
  path: string;
  fullPath: string;
  request: { params?: Schema; query?: Schema; body?: Schema };
  response: { body: Schema };
};
function route<const T extends Omit<Route, "fullPath">>(input: T): T & { fullPath: string } {
  return { ...input, fullPath: `/api${input.path}` };
}
const S1: Schema = { name: "s1" };
const S2: Schema = { name: "s2" };
const core = {
  tools: route({ key: "tools", method: "GET", path: "/mcp/tools", request: {}, response: { body: S1 } }),
  call: route({ key: "call", method: "POST", path: "/mcp/call", request: { body: S2 }, response: { body: S1 } }),
  list: route({ key: "list", method: "GET", path: "/list", request: { query: S1 }, response: { body: S2 } }),
};
function merge<const Core extends Record<string, Route>>(c: Core, extra: Record<string, Route>): Record<string, Route> {
  const merged: Record<string, Route> = { ...c };
  for (const [key, r] of Object.entries(extra)) {
    if (Object.hasOwn(merged, key)) throw new Error(`dup ${key}`);
    merged[key] = r;
  }
  return merged;
}
const extraRoute: Route = { key: "x", method: "GET", path: "/x", fullPath: "/api/x", request: {}, response: { body: S2 } };
const all = merge(core, { x: extraRoute });
for (const [k, r] of Object.entries(all)) {
  const req = r.request.body ? "body" : r.request.query ? "query" : r.request.params ? "params" : "-";
  console.log(k, r.method, r.fullPath, req, r.request.body?.name ?? "", r.response.body.name);
}
console.log(all.tools === core.tools, all.call === core.call, all.x === extraRoute, all.list.request.query === S1);
all.tools.request.body = S2;
const seen: Route = core.tools;
console.log(seen.request.body?.name, seen.request.query === undefined);
