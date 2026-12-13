import { z } from "zod";

// Conformance batch: default / catch / prefault, transform, refine, superRefine, pipe, preprocess, lazy, brand, readonly.
function show(label: string, s: z.ZodType, inputs: unknown[]): void {
  for (let i = 0; i < inputs.length; i++) {
    const r = s.safeParse(inputs[i]);
    if (r.success) console.log(label + "#" + i, "ok", JSON.stringify(r.data));
    else console.log(label + "#" + i, "err", JSON.stringify(r.error.issues));
  }
}

show("default", z.string().default("dflt"), [undefined, "x", 1, null]);
show("defaultFn", z.number().default(() => 7), [undefined, 3]);
show("defaultObj", z.object({ a: z.string().default("a"), b: z.array(z.number()).default([]) }), [{}, { a: "z" }, { b: [1] }]);
show("defaultOpt", z.string().optional().default("d"), [undefined]);
show("prefault", z.string().min(3).prefault("ab"), [undefined, "abc"]);
show("catch", z.number().catch(0), [1, "x", undefined]);
show("catchFn", z.number().catch((ctx) => ctx.issues.length * 100), ["x"]);
show("catchObj", z.object({ n: z.number().catch(-1), s: z.string() }), [{ n: "x", s: "y" }, { n: "x" }]);

show("transform", z.string().transform((s) => s.length), ["abc", 1]);
show("transformChain", z.string().transform((s) => s + "!").transform((s) => s.toUpperCase()), ["hi"]);
show("transformObj", z.object({ a: z.string() }).transform((o) => ({ ...o, len: o.a.length })), [{ a: "xyz" }]);
show("transformIssue", z.string().transform((s, ctx) => {
  if (s === "bad") {
    ctx.addIssue({ code: "custom", message: "bad value" });
    return z.NEVER;
  }
  return s;
}), ["ok", "bad"]);

show("refine", z.number().refine((n) => n % 2 === 0), [2, 3]);
show("refineMsg", z.number().refine((n) => n % 2 === 0, "must be even"), [3]);
show("refineObj", z.number().refine((n) => n > 0, { message: "positive!" }), [-1]);
show("refinePath", z.object({ a: z.string(), b: z.string() }).refine((o) => o.a === o.b, { message: "mismatch", path: ["b"] }), [{ a: "x", b: "y" }, { a: "x", b: "x" }, { a: 1, b: "y" }]);
show("refineAbort", z.string().min(5).refine((s) => s.includes("@"), "need @"), ["ab", "abcdef", "abcd@"]);
show("refineWhen", z.object({ p: z.string(), q: z.string() }).refine((o) => o.p === o.q, { message: "neq", when: () => true }), [{ p: "1", q: "2" }]);
show("superRefine", z.array(z.string()).superRefine((arr, ctx) => {
  if (arr.length > 2) ctx.addIssue({ code: "too_big", maximum: 2, origin: "array", inclusive: true, message: "max 2" });
  if (arr.includes("x")) ctx.addIssue({ code: "custom", message: "no x", path: [arr.indexOf("x")] });
}), [["a"], ["a", "b", "c"], ["x"]]);
show("check", z.string().check(z.minLength(2), z.maxLength(3)), ["a", "ab", "abcd"]);

show("pipe", z.string().transform((s) => Number(s)).pipe(z.number().int()), ["3", "3.5", "x"]);
show("pipeCoerce", z.string().pipe(z.coerce.number()), ["12"]);
show("preprocess", z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().min(1)), ["  a ", "   ", 1]);

interface Node { name: string; children: Node[] }
const NodeS: z.ZodType<Node> = z.lazy(() => z.object({ name: z.string(), children: z.array(NodeS) }));
show("lazy", NodeS, [{ name: "a", children: [{ name: "b", children: [] }] }, { name: "a", children: [{ name: 1, children: [] }] }]);

show("brand", z.string().brand<"Id">(), ["x", 1]);
show("readonly", z.object({ a: z.number() }).readonly(), [{ a: 1 }]);
show("nonoptional", z.string().optional().nonoptional(), [undefined, "x"]);
show("exactOptional", z.object({ a: z.string().exactOptional() }), [{}, { a: undefined }]);
show("custom", z.custom<string>((v) => typeof v === "string" && v.startsWith("#")), ["#a", "a", 1]);
show("customMsg", z.custom<number>((v) => v === 1, "must be one"), [2]);
show("json", z.json(), [{ a: [1, "x", null, true] }, undefined]);

const T = z.object({ id: z.coerce.number(), tags: z.array(z.string()).default(["t"]) });
type TIn = z.input<typeof T>;
type TOut = z.output<typeof T>;
const tin: TIn = { id: "5" };
const tout: TOut = T.parse(tin);
console.log(tout.id + 1, tout.tags.join("|"));
console.log(JSON.stringify(z.string().optional().unwrap().safeParse(undefined)));
console.log(User1().isOptional(), User1().optional().isOptional(), User1().nullable().isNullable());
function User1() { return z.object({ a: z.string() }); }
console.log(z.string().describe("desc").description, z.string().meta({ title: "T" }).meta()?.title);
