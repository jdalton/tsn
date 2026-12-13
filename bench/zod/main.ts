// zod performance: the same program runs on Node (real zod 4.6.7) and compiled by tsn (lib/npm/zod). See README.md.
import { z } from "zod";
import { performance } from "node:perf_hooks";
import { makeJson, N } from "./data.ts";

const User = z.object({
  id: z.number().int().nonnegative(),
  name: z.string().min(1).max(64),
  email: z.email(),
  age: z.number().int().min(0).max(150),
  score: z.number(),
  active: z.boolean(),
  role: z.enum(["admin", "user", "guest"]),
  tags: z.array(z.string()).max(10),
  pos: z.discriminatedUnion("kind", [z.object({ kind: z.literal("point"), x: z.number(), y: z.number() }), z.object({ kind: z.literal("none") })]),
});
const Users = z.array(User);
const Small = z.object({ type: z.literal("message"), text: z.string().min(1), mentioned: z.boolean().optional() });

const data: unknown = JSON.parse(makeJson(N));
// the same records with every 10th one broken (a wrong type and a too-short name)
const bad: unknown = JSON.parse(makeJson(N).replace(/"name":"user(\d*0)"/g, '"name":""').replace(/"age":(\d+),"score":(\d+)/g, (m: string, a: string, s: string) => (Number(a) % 10 === 0 ? '"age":"' + a + '","score":' + s : m)));

function best(label: string, runs: number, f: () => number): void {
  let min = Infinity;
  let check = 0;
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    check = f();
    const t = performance.now() - t0;
    if (t < min) min = t;
  }
  console.log(label.padEnd(44), min.toFixed(2).padStart(9), "ms", "  check", check);
}

best("Users.parse(20000 valid records)", 10, () => (Users.parse(data) as unknown[]).length);
// safeParse's result is used only for .success: no conversion of the output into the declared type (tsn's parse() result is
// extracted into User[] structs, a step Node does not have)
best("Users.safeParse(20000 valid).success", 10, () => (Users.safeParse(data).success ? 20000 : 0));
best("Users.safeParse(20000, every 10th invalid)", 10, () => {
  const r = Users.safeParse(bad);
  return r.success ? 0 : r.error.issues.length;
});
const one = { type: "message", text: "hello", mentioned: true };
best("Small.parse(object literal) x 200000", 5, () => {
  let n = 0;
  for (let i = 0; i < 200000; i++) if ((Small.parse(one) as { text: string }).text.length === 5) n++;
  return n;
});
const oneJson: unknown = JSON.parse('{"type":"message","text":"hello","mentioned":true}');
best("Small.parse(JSON object) x 200000", 5, () => {
  let n = 0;
  for (let i = 0; i < 200000; i++) if ((Small.parse(oneJson) as { text: string }).text.length === 5) n++;
  return n;
});
const s1 = z.string().min(1).max(100);
best("z.string().min().max().parse x 1000000", 5, () => {
  let n = 0;
  for (let i = 0; i < 1000000; i++) n += (s1.parse("abc") as string).length;
  return n;
});
