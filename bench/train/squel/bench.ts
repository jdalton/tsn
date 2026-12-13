// squel: build SQL statements (select / insert / update / delete with joins, sub-queries, expressions, CASE, UNION)
// as text and as parameterised queries. (jsonpath, once part of this workload, fails on v2: ../_fail/jsonpath.)
import squelNs from "squel";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const squel: any = (squelNs as any).select ? squelNs : (squelNs as any).default;
let h = 285, acc = 0;
for (let i = 0; i < 3000; i++) {
  const t = word(), u = word() + "_t", e = squel.expr().and(word() + " = ?", rnd(99)).or(squel.expr().and("price > ?", rnd(1000) / 10).and("name LIKE ?", word() + "%")).and("id IN ?", [rnd(9), rnd(9), rnd(9)]);
  const sel = squel.select({ autoQuoteFieldNames: i % 2 == 0, autoQuoteTableNames: i % 3 == 0 }).from(t, "a").field("a.id").field("COUNT(*)", "n").field(squel.str("UPPER(?)", word()), "up").left_join(u, "b", "a.id = b." + t + "_id").where(e).group("a.id").having("n > ?", rnd(5)).order("n", i % 2 == 0).limit(10 + rnd(90)).offset(rnd(50)).distinct();
  const ins = squel.insert().into(t).setFieldsRows([{ name: word() + "'s", qty: rnd(99), ok: rnd(2) == 0 }, { name: word(), qty: rnd(99), ok: null }]), upd = squel.update().table(t).set("qty = qty + 1").set("name", word()).setFields({ a: rnd(9), b: "x\"y" }).where("id = ?", squel.select().field("MAX(id)").from(u)).limit(1), del = squel.delete().from(t).where(squel.expr().and("id < ?", rnd(1000))).order("id");
  const p = sel.toParam(), cs = squel.case().when("a > ?", rnd(9)).then("hi").when("a < 0").then(squel.str("NEG(?)", 1)).else("lo");
  const s = sel.toString() + "|" + p.text.length + ":" + p.values.join(",") + "|" + ins.toString() + "|" + ins.toParam().values.length + "|" + upd.toString() + "|" + del.toParam().text + "|" + cs.toString() + "|" + squel.select().from(sel, "sub").union(squel.select().from(u)).toString().length;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
