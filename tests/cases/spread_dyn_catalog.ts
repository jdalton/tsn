// `[...Object.values(catalog)]` into an array of a union of objects, where the catalog is a mapped type over a data object
// (pi-ai's ChatModelCatalog<typeof values, P>): the catalog is a dictionary of dynamic values, each item is converted on the way in.
interface Model { type?: "chat"; id: string; name: string; ctx: number }
interface Img { type: "img"; id: string; name: string; sizes: string[] }
type Any = Model | Img;
type Groups = Record<string, Record<string, { name: string; ctx?: number; sizes?: string[]; type: string }>>;
type Catalog<G extends Groups> = { [K in keyof G["chat"] as `m/${K & string}`]: Model & { id: `m/${K & string}` } };
function flat(g: Groups): Record<string, object> {
  // built from data that is dynamic at runtime (pi's comes from a JSON module); `type` is optional for chat models, b has none
  return JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(g.chat).map(([k, v]) => [`m/${k}`, k === "a" ? { type: "chat", id: `m/${k}`, name: v.name, ctx: v.ctx ?? 0 } : { id: `m/${k}`, name: v.name, ctx: v.ctx ?? 0 }]))));
}
function flatten<const G extends Groups>(g: G): Catalog<G> {
  return flat(g) as Catalog<G>;
}
const data = { chat: { a: { name: "A", ctx: 5, type: "chat" }, b: { name: "B", type: "chat" } } };
const CAT = flatten(data);
const extra: Img[] = [{ type: "img", id: "i", name: "I", sizes: ["s"] }];
const all: readonly Any[] = [...Object.values(CAT), ...extra];
for (const m of all) console.log(m.id, m.name, m.type === "img" ? m.sizes.join(",") : m.ctx);
