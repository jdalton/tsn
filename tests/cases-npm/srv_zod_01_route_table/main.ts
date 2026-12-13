// table `as const satisfies Record<string, Route>`, an app fragment, and mergeAppAgentApis copying both into Record<string, Route>.
import type { z } from "zod";
import { z as zz } from "zod";

type Method = "GET" | "POST" | "DELETE";
type Response = { kind?: "json"; body: z.ZodType } | { kind: "binary" } | { kind: "empty" };
type Route = {
  key: string;
  method: Method;
  path: string;
  fullPath: string;
  client: { resource: string; method: string };
  description: string;
  request: { params?: z.ZodType; query?: z.ZodType; body?: z.ZodType };
  response: Response;
};
interface Meta { sideEffect: "read" | "write"; destructive: boolean }
type AppRoute = Route & { meta: Meta; visibility?: { entry: string; reason: string }; authority?: { reason: string } };
type App<Id extends string = string, Routes extends Record<string, AppRoute> = Record<string, AppRoute>> = { readonly id: Id; readonly routes: Routes };

function route<const T extends Omit<Route, "fullPath">>(input: T): T & { fullPath: string } {
  return { ...input, fullPath: `/api/agent${input.path}` };
}
function defineApp<const Id extends string, const Routes extends Record<string, AppRoute>>(id: Id, routes: Routes): App<Id, Routes> {
  for (const [key, r] of Object.entries(routes) as Array<[string, AppRoute]>) {
    if (r.key !== key) throw new Error(`${id}'s route ${key} has key ${r.key}`);
  }
  return { id, routes };
}
function appRoutesOf(apps: readonly App[]): Array<{ app: string; route: AppRoute }> {
  return apps.flatMap((app) => Object.values(app.routes).map((r) => ({ app: app.id, route: r })));
}
function merge<const Core extends Record<string, Route>, const Apps extends readonly App[]>(core: Core, apps: Apps): Record<string, Route> {
  const merged: Record<string, Route> = { ...core };
  const clientMethods = new Map<string, string>();
  for (const [key, r] of Object.entries(core)) clientMethods.set(`${r.client.resource}.${r.client.method}`, key);
  for (const app of apps) {
    for (const [key, r] of Object.entries(app.routes)) {
      if (Object.hasOwn(merged, key)) throw new Error(`route ${key} of ${app.id} is already a route`);
      const cm = `${r.client.resource}.${r.client.method}`;
      if (clientMethods.get(cm) !== undefined) throw new Error(`route ${key} of ${app.id} is the client's ${cm}`);
      merged[key] = r;
      clientMethods.set(cm, key);
    }
  }
  return merged;
}

const listQuery = zz.object({ target: zz.string().optional(), limit: zz.coerce.number().int().optional() });
const listResponse = zz.object({ items: zz.array(zz.object({ id: zz.string(), title: zz.string() })) });
const idParams = zz.object({ artifact: zz.string() });
const sendBody = zz.object({ text: zz.string().min(1) });

const artifactsApi = defineApp("artifacts", {
  artifactList: route({
    key: "artifactList", method: "GET", path: "/artifacts", client: { resource: "artifacts", method: "list" },
    description: "List artifacts.", request: { query: listQuery }, response: { body: listResponse },
    meta: { sideEffect: "read", destructive: false }, visibility: { entry: "unified", reason: "visible artifacts" },
  }),
  artifactFile: route({
    key: "artifactFile", method: "GET", path: "/artifacts/:artifact/file", client: { resource: "artifacts", method: "file" },
    description: "One file.", request: { params: idParams }, response: { kind: "binary" },
    meta: { sideEffect: "read", destructive: false }, visibility: { entry: "unified", reason: "one artifact" },
  }),
  artifactDelete: route({
    key: "artifactDelete", method: "DELETE", path: "/artifacts/:artifact", client: { resource: "artifacts", method: "delete" },
    description: "Delete.", request: { params: idParams }, response: { kind: "empty" },
    meta: { sideEffect: "write", destructive: true }, authority: { reason: "own artifact" },
  }),
});
const apps = [artifactsApi] as const;

const coreRoutes = {
  messageSend: route({
    key: "messageSend", method: "POST", path: "/messages", client: { resource: "messages", method: "send" },
    description: "Send a message.", request: { body: sendBody }, response: { body: zz.object({ id: zz.string() }) },
  }),
  mentionsList: route({
    key: "mentionsList", method: "GET", path: "/mentions", client: { resource: "mentions", method: "list" },
    description: "List mentions.", request: { query: listQuery }, response: { body: listResponse },
  }),
  health: route({
    key: "health", method: "GET", path: "/health", client: { resource: "server", method: "health" },
    description: "Health.", request: {}, response: { kind: "empty" },
  }),
} as const satisfies Record<string, Route>;

const contract = merge(coreRoutes, apps);
for (const [key, r] of Object.entries(contract)) {
  const req = [("params" in r.request ? "params" : ""), ("query" in r.request ? "query" : ""), ("body" in r.request ? "body" : "")].filter((k) => k !== "").join("+") || "-";
  const res = "body" in r.response ? "json" : r.response.kind;
  console.log(key, r.method, r.fullPath, r.client.resource + "." + r.client.method, req, res);
}
const send = contract["messageSend"]!;
console.log(send.request.body?.safeParse({ text: "" }).success, send.request.body?.safeParse({ text: "hi" }).success);
const list = contract["artifactList"]!;
console.log(JSON.stringify(list.request.query?.parse({ target: "#a", limit: "5" })));
console.log(appRoutesOf(apps).map(({ app, route: r }) => `${app}:${r.key}:${r.meta.sideEffect}${r.visibility ? "/" + r.visibility.entry : ""}`).join(" "));
