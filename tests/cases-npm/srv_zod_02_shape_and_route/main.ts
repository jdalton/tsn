// One schema-valued object type used both ways (codegen/zodshape.rs): `listFields` is a zod shape (it reaches z.object and
// .extend) and is also the `request` of a route literal, whose declared type is the plain object `{ params?; query?; body? }`.
// Values of the type reach a shape position, so the type is a dictionary everywhere; the route's request is converted explicitly
// from it, and both views read the same schemas.
import { z } from "zod";

type Route = { key: string; request: { params?: z.ZodType; query?: z.ZodType; body?: z.ZodType }; response: { body: z.ZodType } | { kind: "empty" } };

const listFields = { query: z.string().min(1), body: z.number().int() };
const listSchema = z.object(listFields);
const extended = z.object({ id: z.string() }).extend(listFields);
const routes: Record<string, Route> = {
  list: { key: "list", request: listFields, response: { body: listSchema } },
  ping: { key: "ping", request: {}, response: { kind: "empty" } },
};
for (const [k, r] of Object.entries(routes)) {
  const req = [("params" in r.request ? "params" : ""), ("query" in r.request ? "query" : ""), ("body" in r.request ? "body" : "")].filter((x) => x !== "").join("+") || "-";
  console.log(k, req, "body" in r.response ? "json" : r.response.kind);
}
const list = routes["list"]!;
console.log(list.request.query?.safeParse("").success, list.request.query?.safeParse("x").success, list.request.body?.safeParse(1.5).success);
console.log(listSchema.safeParse({ query: "q", body: 2 }).success, listSchema.safeParse({ query: "", body: 2 }).success);
console.log(JSON.stringify(extended.parse({ id: "i", query: "q", body: 3, extra: true })));
console.log(Object.keys(listSchema.shape).join(","), Object.keys(extended.shape).join(","));
