// required `visibility`) and the declared route type the app array is read through (`visibility?` / `authority?` optional) must
// share one representation: the routes are reached both ways and their identity is observable, so they cannot be copied.
type Meta = { read: boolean };
type Vis = { entry: string };
type Auth = { reason: string };
type Route = { key: string; method: string; path: string; fullPath: string; request: { query?: string; body?: string }; response: { kind?: "json"; body: string } | { kind: "empty" } };
type AppRoute = Route & { meta: Meta; visibility?: Vis; authority?: Auth };
type App<Routes extends Record<string, AppRoute> = Record<string, AppRoute>> = { readonly id: string; readonly routes: Routes };
function route<const T extends Omit<Route, "fullPath">>(input: T): T & { fullPath: string } {
  return { ...input, fullPath: `/api${input.path}` };
}
function defineApp<const Routes extends Record<string, AppRoute>>(id: string, routes: Routes): App<Routes> {
  for (const [key, r] of Object.entries(routes) as Array<[string, AppRoute]>) {
    if (r.key !== key) throw new Error(`bad key ${key}`);
    if (r.method === "GET" ? !r.visibility || r.authority : !r.authority || r.visibility) throw new Error(`bad facts ${key}`);
  }
  return { id, routes };
}
function routesOf(apps: readonly App[]): Array<{ app: string; route: AppRoute }> {
  return apps.flatMap((app) => Object.values(app.routes).map((route) => ({ app: app.id, route })));
}
const READ: Meta = { read: true };
const art = defineApp("art", {
  list: route({ key: "list", method: "GET", path: "/art", request: { query: "q" }, response: { body: "b" }, meta: READ, visibility: { entry: "u" } }),
  del: route({ key: "del", method: "POST", path: "/art/:id", request: { body: "x" }, response: { kind: "empty" }, meta: { read: false }, authority: { reason: "own" } }),
});
export const apps = [art] as const;
const all = routesOf(apps);
const meta = Object.fromEntries(all.map(({ route }) => [route.key, route.meta]));
console.log(JSON.stringify(meta));
console.log(all.map(({ app, route }) => `${app}:${route.key}:${route.fullPath}:${route.visibility?.entry ?? "-"}:${route.authority?.reason ?? "-"}`).join(" "));
console.log(all[0].route === apps[0].routes.list, all[1].route === art.routes.del, meta.list === READ);
all[0].route.meta = { read: false };
console.log(apps[0].routes.list.meta.read, art.routes.list.meta.read);
