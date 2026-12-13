import { z } from "zod";

// Conformance batch: ZodError surface (message, issues, flatten, format, treeify / prettify), parse throwing, custom error maps.
const S = z.object({
  name: z.string().min(2),
  age: z.number().int(),
  tags: z.array(z.string().max(3)),
  addr: z.object({ zip: z.string().length(5), city: z.string() }),
});
const bad = { name: "a", age: 1.5, tags: ["ok", "toolong", 3], addr: { zip: "1", city: 7 } };
const r = S.safeParse(bad);
if (!r.success) {
  console.log(r.error.name);
  console.log(r.error.message);
  console.log(JSON.stringify(r.error.flatten()));
  console.log(JSON.stringify(z.flattenError(r.error)));
  console.log(JSON.stringify(r.error.format()));
  console.log(JSON.stringify(z.formatError(r.error)));
  console.log(z.prettifyError(r.error));
  console.log(JSON.stringify(z.treeifyError(r.error)));
  console.log(r.error instanceof z.ZodError, r.error instanceof Error);
  console.log(JSON.stringify(r));
  console.log(String(r.error).slice(0, 40));
}
try {
  S.parse({ name: "abc", age: 1, tags: [], addr: { zip: "12345", city: 1 } });
} catch (e) {
  if (e instanceof z.ZodError) {
    console.log("threw", e.issues.length, JSON.stringify(e.issues[0]?.path), e.issues[0]?.code);
    for (const iss of e.issues) console.log(iss.path.join("."), iss.message);
  }
}
const ok = S.safeParse({ name: "abc", age: 1, tags: ["a"], addr: { zip: "12345", city: "c" } });
console.log(JSON.stringify(ok));

const withMap = z.string({ error: (iss) => (iss.input === undefined ? "Field is required" : undefined) });
console.log(JSON.stringify(withMap.safeParse(undefined).error?.issues));
console.log(JSON.stringify(withMap.safeParse(1).error?.issues));
const perParse = z.number().min(10);
console.log(JSON.stringify(perParse.safeParse(1, { error: () => "per-parse message" }).error?.issues));
const issueCodes = z.object({ e: z.enum(["a", "b"]), l: z.literal(1), u: z.union([z.string(), z.number()]) }).safeParse({ e: "c", l: 2, u: null });
if (!issueCodes.success) for (const i of issueCodes.error.issues) console.log(i.code, JSON.stringify(i));
const unrec = z.strictObject({ a: z.string() }).safeParse({ a: "x", b: 1, c: 2 });
if (!unrec.success) console.log(unrec.error.issues[0]?.code, JSON.stringify(unrec.error.issues));
const recKeys = z.record(z.enum(["k1"]), z.string()).safeParse({ k2: "x" });
if (!recKeys.success) console.log(JSON.stringify(recKeys.error.issues));
const tooBigArr = z.array(z.number()).max(1).safeParse([1, 2]);
if (!tooBigArr.success) console.log(tooBigArr.error.issues[0]?.message);
const notMult = z.number().multipleOf(3).safeParse(4);
if (!notMult.success) console.log(JSON.stringify(notMult.error.issues));
const discFail = z.discriminatedUnion("t", [z.object({ t: z.literal("x") })]).safeParse({ t: "y" });
if (!discFail.success) console.log(JSON.stringify(discFail.error.issues));
