import { z } from "zod";

function show(label: string, schema: z.ZodType, v: unknown): void {
  const r = schema.safeParse(v);
  if (r.success) console.log(label, "ok", JSON.stringify(r.data));
  else console.log(label, "err", JSON.stringify(r.error.issues));
}

// objects: strip / strict / loose, optional / nullable / nullish / default / catch
const Base = z.object({ id: z.string(), n: z.number().optional(), tag: z.string().nullable(), note: z.string().nullish() });
show("obj1", Base, { id: "a", tag: null, extra: 1 });
show("obj2", Base, { id: "a", n: null, tag: undefined });
show("obj3", Base.strict(), { id: "a", tag: "t", extra: 1, more: 2 });
show("obj4", Base.passthrough(), { id: "a", tag: "t", extra: 1 });
show("obj5", z.strictObject({ a: z.string() }), { a: "x", b: 1 });
show("obj6", z.looseObject({ a: z.string() }), { b: 1, a: "x" });
show("obj7", z.object({ a: z.unknown() }), {});
show("obj8", z.object({ a: z.string().default("d"), b: z.array(z.string()).default([]) }), {});
show("obj9", z.object({ a: z.number().catch(7) }), { a: "x" });
show("obj10", z.object({ a: z.number().catch((ctx) => -1) }), { a: "x" });
show("obj11", z.object({ a: z.string().optional().default("dd") }), { a: undefined });
show("obj12", z.object({ inner: z.object({ x: z.number() }) }), { inner: { x: "1" } });
show("obj13", z.object({ list: z.array(z.object({ k: z.string() })) }), { list: [{ k: 1 }, { k: "ok" }, {}] });
show("obj14", z.object({}), []);
show("obj15", z.object({ a: z.never().optional() }), { a: 1 });
show("obj16", z.object({ c: z.never({ error: "Only a Stack has children" }).optional() }), { c: [] });

// extend / pick / omit / partial / required / merge / keyof / shape
const Ext = Base.extend({ more: z.boolean() });
show("ext1", Ext, { id: "a", tag: null, more: "no" });
show("pick1", Base.pick({ id: true }), { id: 1, tag: 3 });
show("omit1", Base.omit({ tag: true, note: true }), { id: "q" });
show("part1", Base.partial(), {});
show("part2", Base.partial({ id: true }), {});
show("req1", z.object({ a: z.string().optional() }).required(), {});
show("merge1", z.object({ a: z.string() }).merge(z.object({ b: z.number() })), { a: "1" });
show("keyof1", Base.keyof(), "nope");
const Spread = z.object({ ...Base.shape, z: z.literal(1) });
show("spread1", Spread, { id: "a", tag: null, z: 2 });

// unions and discriminated unions
const U = z.union([z.string(), z.number()]);
show("u1", U, "s");
show("u2", U, true);
show("u3", z.union([z.object({ a: z.string() }), z.object({ b: z.number() })]), { b: "x" });
show("u4", z.union([z.string().min(3), z.number()]), "ab");
const DU = z.discriminatedUnion("type", [
  z.object({ type: z.literal("a"), x: z.string() }),
  z.object({ type: z.literal("b"), y: z.number() }),
]);
show("du1", DU, { type: "a", x: "1" });
show("du2", DU, { type: "b", y: "1" });
show("du3", DU, { type: "c" });
show("du4", DU, "nope");
show("du5", z.discriminatedUnion("kind", [z.object({ kind: z.enum(["p", "q"]), v: z.string() }), z.object({ kind: z.literal("r") })]), { kind: "q", v: 1 });

// records
show("rec1", z.record(z.string(), z.number()), { a: 1, b: "2" });
show("rec2", z.record(z.string(), z.number()), [1]);
show("rec3", z.record(z.enum(["a", "b"]), z.number()), { a: 1 });
show("rec4", z.record(z.string().min(2), z.boolean()), { a: true, bb: false });
show("rec5", z.record(z.string(), z.json()), { a: { b: [1, "x", null, true] } });

// refinements, transforms, pipes, preprocess
const Pw = z.object({ pw: z.string(), confirm: z.string() }).refine((v) => v.pw === v.confirm, { message: "mismatch", path: ["confirm"] });
show("ref1", Pw, { pw: "a", confirm: "b" });
show("ref2", Pw, { pw: "a" });
show("ref3", z.string().refine((s) => s.length > 2, "too short").refine((s) => s.startsWith("x"), "need x"), "ab");
show("ref4", z.string().refine((s) => s.length > 2, { message: "abort", abort: true }).refine((s) => s.startsWith("x"), "need x"), "ab");
const SR = z.object({ kind: z.string(), count: z.number() }).superRefine((v, ctx) => {
  if (v.kind === "none" && v.count !== 0) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "none needs zero", path: ["count"] });
  if (v.count > 10) ctx.addIssue({ code: "custom", message: "too many" });
  if (v.count < 0) ctx.addIssue("negative");
});
show("sr1", SR, { kind: "none", count: 11 });
show("sr2", SR, { kind: "x", count: -1 });
show("sr3", SR, { kind: 1, count: 1 });
show("tr1", z.string().transform((s) => s.length), "abcd");
show("tr2", z.string().transform((s) => s.length).pipe(z.number().max(2)), "abcd");
show("tr3", z.number().transform((n, ctx) => { if (n < 0) ctx.addIssue({ code: "custom", message: "neg" }); return n * 2; }), -2);
show("pre1", z.preprocess((v) => (typeof v === "string" ? Number(v) : v), z.number().int()), "12");
show("pre2", z.preprocess((v) => (typeof v === "string" ? Number(v) : v), z.number().int()), "1.5");
show("ow1", z.string().overwrite((t) => t.trimEnd()).max(3), "abc   ");

// parse throws a ZodError
try {
  z.object({ a: z.string() }).parse({ a: 1 });
} catch (e) {
  if (e instanceof Error) console.log("throw", e.name, e.message);
}
const r = z.object({ a: z.string(), b: z.object({ c: z.number() }) }).safeParse({ b: { c: "x" } });
if (!r.success) {
  console.log("flatten", JSON.stringify(r.error.flatten()));
  console.log("format", JSON.stringify(r.error.format()));
  console.log("pretty", z.prettifyError(r.error));
}

// describe / meta / registry
const D = z.string().describe("a name").min(1);
console.log("desc", D.description, z.string().description);
const M = z.object({ a: z.string() }).meta({ id: "Thing", title: "T" });
console.log("meta", JSON.stringify(z.globalRegistry.get(M)), JSON.stringify(M.meta()));
console.log("locale", z.config().localeError?.({ code: "too_small", origin: "string", minimum: 3, inclusive: true, input: "a", path: [] } as unknown as z.core.$ZodRawIssue));
