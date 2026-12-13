// elsewhere (not a last use). The parameter is `readonly App[]` (routes as a dictionary), the argument's elements store their routes
// as a struct; the callee only reads the array and nothing in it is ever written, so a converted copy is passed (codegen/arrsnap.rs).
type R = { key: string; n: number; meta: { w: boolean } };
type App<Routes extends Record<string, R> = Record<string, R>> = { readonly id: string; readonly routes: Routes };
function defineApp<const Routes extends Record<string, R>>(id: string, routes: Routes): App<Routes> {
  return { id, routes };
}
function routesOf(apps: readonly App[]): Array<{ app: string; route: R }> {
  return apps.flatMap((app) => Object.values(app.routes).map((route) => ({ app: app.id, route })));
}
const a1 = defineApp("x", { p: { key: "p", n: 1, meta: { w: true } }, q: { key: "q", n: 2, meta: { w: false } } });
export const apps = [a1] as const;
const meta = Object.fromEntries(routesOf(apps).map(({ route }) => [route.key, route.meta.w]));
console.log(JSON.stringify(meta));
console.log(routesOf(apps).map(({ app, route }) => `${app}:${route.key}:${route.n}`).join(" "));
console.log(apps.length, apps[0].id, apps[0].routes.q.n);
