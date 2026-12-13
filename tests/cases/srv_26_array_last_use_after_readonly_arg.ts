// parameter it only reads) and then, as its last use, to appAgentApiRoutesOf(apps: readonly App[]), whose element type stores the routes as a
// dictionary. The earlier call keeps nothing of the array, so the last use may copy it into the parameter's representation.
type R = { key: string; n: number; sub: { a?: string; b?: string } };
type AR = R & { meta: { w: boolean }; vis?: { e: string } };
type App<Id extends string = string, Routes extends Record<string, AR> = Record<string, AR>> = { readonly id: Id; readonly routes: Routes };
function route<const T extends R>(input: T): T & { full: string } {
  return { ...input, full: "/" + input.key };
}
function defineApp<const Id extends string, const Routes extends Record<string, AR>>(id: Id, routes: Routes): App<Id, Routes> {
  return { id, routes };
}
function keysOf(apps: readonly App[]): string[] {
  return apps.flatMap((a) => Object.values(a.routes).map((r) => a.id + ":" + r.key + (r.vis ? "/" + r.vis.e : "") + (r.meta.w ? "!" : "")));
}
function merge<const C extends Record<string, R>, const Apps extends readonly App[]>(core: C, apps: Apps): Record<string, R> {
  const m: Record<string, R> = { ...core };
  for (const app of apps) for (const [k, r] of Object.entries(app.routes)) m[k] = r;
  return m;
}
const a1 = defineApp("x", {
  p: route({ key: "p", n: 1, sub: { a: "s" }, meta: { w: true }, vis: { e: "u" } }),
  q: route({ key: "q", n: 2, sub: {}, meta: { w: false } }),
});
const apps = [a1] as const;
const core = { c: route({ key: "c", n: 3, sub: { b: "t" } }) } as const satisfies Record<string, R>;
const all = merge(core, apps);
console.log(Object.keys(all).join(","), all["p"]!.n, all["c"]!.sub.b);
console.log(keysOf(apps).join(" "));
