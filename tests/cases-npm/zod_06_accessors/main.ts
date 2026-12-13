import { z } from "zod";
type UnknownKeys = "strict" | "strip";
function cardObject<S extends z.core.$ZodLooseShape>(shape: S, unknownKeys: UnknownKeys) {
  return unknownKeys === "strict" ? z.strictObject(shape) : z.object({ ...shape, children: z.never({ error: "Only a Stack has children" }).optional() });
}
const passthroughObject = <T extends z.ZodRawShape>(shape: T) => z.object(shape).passthrough();
const object = <S extends z.core.$ZodLooseShape>(shape: S) => cardObject(shape, "strip");
const A = z.discriminatedUnion("type", [
  z.object({ type: z.literal("open"), url: z.string() }),
  z.object({ type: z.literal("copy"), text: z.string() }),
]);
console.log(A.options.map((option) => option.shape.type.value).join(","));
const E = z.enum(["a", "b"]);
console.log(E.options.join("|"), E.enum.a);
const Base = z.object({ patterns: z.array(z.object({ k: z.string() })), action: z.enum(["x", "y"]) });
const P = z.object({ pattern: Base.shape.patterns.element, action: Base.shape.action });
console.log(JSON.stringify(P.parse({ pattern: { k: "v" }, action: "y" })));
console.log(JSON.stringify(passthroughObject({ a: z.number() }).safeParse({ a: 1, b: 2 })));
const show = (r: z.ZodSafeParseResult<unknown>) => console.log(r.success ? JSON.stringify(r.data) : JSON.stringify(r.error.issues));
show(object({ a: z.number() }).safeParse({ a: 1, children: [] }));
show(cardObject({ a: z.number() }, "strict").safeParse({ a: 1, b: 1 }));
const passthroughEmpty = <T extends z.ZodRawShape>(shape: T) => z.object(shape).passthrough();
console.log(JSON.stringify(passthroughEmpty({}).safeParse({ a: 1 }).data));
