import * as v from "./src-upstream/library/mod.ts";

// 对象校验（成功 + 失败）各 10 万次：object / array / pipe / union / optional
const User = v.object({
  name: v.pipe(v.string(), v.minLength(1), v.trim()),
  age: v.pipe(v.number(), v.integer(), v.minValue(0)),
  email: v.pipe(v.string(), v.email()),
  tags: v.array(v.string()),
  role: v.picklist(["admin", "user"]),
  id: v.union([v.string(), v.number()]),
  note: v.optional(v.string(), "-"),
});
const t0 = Date.now();
let ok = 0, bad = 0, chars = 0;
for (let i = 0; i < 100000; i++) {
  const good = { name: " u" + i + " ", age: i % 90, email: "u" + i + "@x.com", tags: ["a", "b" + (i % 7)], role: i % 3 === 0 ? "admin" : "user", id: i % 2 === 0 ? i : "s" + i };
  const r = v.safeParse(User, good);
  if (r.success) {
    ok++;
    chars += r.output.name.length + r.output.note.length;
  }
  const wrong = { name: "", age: -1.5, email: "nope", tags: [1], role: "root", id: true };
  const r2 = v.safeParse(User, wrong);
  if (!r2.success) bad += r2.issues.length;
}
console.log(ok, bad, chars);
console.error("valibot", Date.now() - t0);
