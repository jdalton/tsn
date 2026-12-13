// A quoted-key object literal `{…} as const satisfies Record<string, Route>` (stored as a dictionary of Route structs) handed to a
// generic `<const Core extends Record<string, Route>>(core: Core)` whose body spreads it into a written `Record<string, Route>`
// same objects, so a copy is refused and both sides become dictionaries of dynamic values.
class Schema {
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
}
type Response = { kind?: "json"; body: Schema } | { kind: "binary" } | { kind: "empty" };
type Route = {
  key: string;
  method: "GET" | "POST";
  path: string;
  fullPath: string;
  client: { resource: string; method: string };
  request: { params?: Schema; query?: Schema; body?: Schema };
  response: Response;
};
type App = { id: string; routes: Record<string, Route> };

function route<const T extends Omit<Route, "fullPath">>(input: T): T & { fullPath: string } {
  return { ...input, fullPath: `/api${input.path}` };
}

const listQuery = new Schema("listQuery");
const core = {
  "a.list": route({ key: "a.list", method: "GET", path: "/a", client: { resource: "a", method: "list" }, request: { query: listQuery }, response: { body: new Schema("list") } }),
  "a.send": route({ key: "a.send", method: "POST", path: "/a", client: { resource: "a", method: "send" }, request: { body: new Schema("send") }, response: { kind: "empty" } }),
  "a.raw": route({ key: "a.raw", method: "GET", path: "/a/raw", client: { resource: "a", method: "raw" }, request: {}, response: { kind: "binary" } }),
} as const satisfies Record<string, Route>;

function merge<const Core extends Record<string, Route>, const Apps extends readonly App[]>(c: Core, apps: Apps): Core {
  const merged: Record<string, Route> = { ...c };
  const seen = new Map<string, string>();
  for (const [key, r] of Object.entries(c)) seen.set(`${r.client.resource}.${r.client.method}`, key);
  for (const app of apps) {
    for (const [key, r] of Object.entries(app.routes)) {
      if (Object.hasOwn(merged, key)) throw new Error(`route ${key} of ${app.id} is already a route`);
      const cm = `${r.client.resource}.${r.client.method}`;
      const taken = seen.get(cm);
      if (taken !== undefined) throw new Error(`route ${key} of ${app.id} is ${cm}, which ${taken} already is`);
      merged[key] = r;
      seen.set(cm, key);
    }
  }
  return merged as Core;
}

const apps = [{ id: "b", routes: { "b.get": route({ key: "b.get", method: "GET", path: "/b", client: { resource: "b", method: "get" }, request: {}, response: { kind: "empty" } }) } }] as const;
const contract = merge(core, apps);
for (const [k, r0] of Object.entries(contract)) {
  const r: Route = r0;
  console.log(k, r.method, r.fullPath, r.client.resource, r.client.method, r.response.kind ?? "json", r.request.query?.name);
}
console.log(contract["a.list"].fullPath, contract["a.list"].request.query === listQuery, Object.keys(contract).length);
try {
  merge(core, [{ id: "c", routes: { "c.x": route({ key: "c.x", method: "GET", path: "/c", client: { resource: "a", method: "list" }, request: {}, response: { kind: "empty" } }) } }]);
} catch (e) {
  console.log((e as Error).message);
}
// an identity comparison of shapeless operands somewhere in the program (makes a dictionary copy observable)
function same(a: unknown, b: unknown): boolean {
  return a === b;
}
console.log(same(contract, core), same(core, core));
