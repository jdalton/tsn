import { z } from "zod";

// Conformance batch: objects, arrays, tuples, records, unions, discriminated unions.
function show(label: string, s: z.ZodType, inputs: unknown[]): void {
  for (let i = 0; i < inputs.length; i++) {
    const r = s.safeParse(inputs[i]);
    if (r.success) console.log(label + "#" + i, "ok", JSON.stringify(r.data));
    else console.log(label + "#" + i, "err", JSON.stringify(r.error.issues));
  }
}

const User = z.object({ name: z.string(), age: z.number().int().nonnegative(), email: z.email().optional() });
show("obj", User, [
  { name: "a", age: 1 },
  { age: 1, name: "a", extra: true },
  { name: 1, age: -1, email: "bad" },
  {},
  null,
  [],
  "x",
  { name: "a", age: 1, email: undefined },
]);
show("strict", User.strict(), [{ name: "a", age: 1, x: 1, y: 2 }, { name: "a", age: 1 }]);
show("strictObject", z.strictObject({ a: z.string() }), [{ a: "x", b: 1 }]);
show("passthrough", User.passthrough(), [{ name: "a", age: 1, x: 1 }]);
show("loose", z.looseObject({ a: z.string() }), [{ a: "x", b: [1] }]);
show("catchall", z.object({ a: z.string() }).catchall(z.number()), [{ a: "x", b: 1 }, { a: "x", b: "y" }]);
show("strip", User.strict().strip(), [{ name: "a", age: 1, x: 1 }]);
show("extend", User.extend({ admin: z.boolean() }), [{ name: "a", age: 1, admin: true }, { name: "a", age: 1 }]);
show("pick", User.pick({ name: true }), [{ name: "a", age: "x" }, {}]);
show("omit", User.omit({ name: true }), [{ age: 2 }, { name: "a" }]);
show("partial", User.partial(), [{}, { age: "x" }]);
show("partialSome", User.partial({ age: true }), [{ name: "n" }, {}]);
show("required", User.partial().required(), [{}, { name: "n", age: 1 }]);
show("merge", User.merge(z.object({ name: z.number() })), [{ name: 1, age: 1 }]);
show("keyof", User.keyof(), ["name", "email", "nope"]);
console.log(Object.keys(User.shape).join(","));
show("nested", z.object({ a: z.object({ b: z.object({ c: z.string() }) }) }), [{ a: { b: { c: 1 } } }, { a: { b: null } }, { a: {} }]);
show("objSpread", z.object({ ...User.shape, id: z.string() }), [{ name: "a", age: 2, id: 3 }]);

show("array", z.array(z.number()), [[1, 2], [], [1, "2", 3, null], "x", { length: 0 }]);
show("arrMin", z.array(z.string()).min(2), [["a"], ["a", "b"]]);
show("arrMax", z.array(z.string()).max(1, "one at most"), [["a", "b"]]);
show("arrLen", z.array(z.string()).length(1), [[], ["a"]]);
show("arrNonempty", z.array(z.string()).nonempty(), [[]]);
show("arrMethod", z.string().array(), [["a", 1]]);
show("arrObj", z.array(z.object({ id: z.number() })), [[{ id: 1 }, { id: "2" }, {}]]);
show("arrNested", z.array(z.array(z.boolean())), [[[true], [1]]]);

show("tuple", z.tuple([z.string(), z.number()]), [["a", 1], ["a"], ["a", 1, 2], [1, "a"], "x"]);
show("tupleRest", z.tuple([z.string()], z.number()), [["a", 1, 2], ["a", "b"]]);
show("tupleOpt", z.tuple([z.string(), z.number().optional()]), [["a"], ["a", 1], []]);

show("record", z.record(z.string(), z.number()), [{ a: 1, b: 2 }, { a: "x" }, [], null]);
show("recordEnum", z.record(z.enum(["a", "b"]), z.number()), [{ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 2, c: 3 }]);
show("partialRecord", z.partialRecord(z.enum(["a", "b"]), z.number()), [{ a: 1 }, { c: 1 }]);
show("recordKeyCheck", z.record(z.string().min(2), z.boolean()), [{ ab: true, c: false }]);

show("union", z.union([z.string(), z.number()]), ["a", 1, true, null]);
show("unionObj", z.union([z.object({ a: z.string() }), z.object({ b: z.number() })]), [{ a: "x" }, { b: 1 }, { a: 1 }, { c: 1 }]);
show("unionLit", z.union([z.literal("a"), z.literal("b")]), ["a", "c"]);
show("or", z.string().or(z.boolean()), [true, 1]);
const Shape = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("circle"), r: z.number() }),
  z.object({ kind: z.literal("rect"), w: z.number(), h: z.number() }),
  z.object({ kind: z.enum(["dot", "point"]) }),
]);
show("disc", Shape, [
  { kind: "circle", r: 1 },
  { kind: "rect", w: 1 },
  { kind: "tri" },
  { r: 1 },
  { kind: "dot", extra: 1 },
  "x",
  null,
]);
const Nested = z.discriminatedUnion("type", [
  z.object({ type: z.literal("a"), v: z.string() }),
  z.object({ type: z.literal("b"), v: z.array(z.number()) }),
]);
show("discArr", z.array(Nested), [[{ type: "a", v: "x" }, { type: "b", v: [1, "2"] }, { type: "c" }]]);
show("nullableObj", z.object({ a: z.string().nullable(), b: z.number().nullish() }), [{ a: null }, { a: "x", b: null }, { a: undefined }]);
show("optionalObj", z.object({ a: z.optional(z.string()) }), [{}, { a: 1 }]);
show("intersection-like", z.object({ a: z.string() }).and(z.object({ b: z.number() })), [{ a: "x", b: 1 }, { a: "x" }]);
