import { z } from "zod";
const S = z.object({ a: z.string().min(2), b: z.number().int().positive().optional(), c: z.enum(["x", "y"]).default("x") });
type T = z.infer<typeof S>;
const show = (label: string, v: unknown) => {
  const r = S.safeParse(v);
  if (r.success) console.log(label, "ok", JSON.stringify(r.data));
  else console.log(label, "err", JSON.stringify(r.error.issues));
};
show("1", { a: "hello", b: 3 });
show("2", { a: "h", b: -1.5, c: "z" });
show("3", "nope");
show("4", { b: "x" });
const v: T = S.parse({ a: "yy", c: "y" });
console.log(v.a, v.b, v.c);
