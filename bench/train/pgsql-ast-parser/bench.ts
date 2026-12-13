// kysely + pgsql-ast-parser: build typed SQL queries (joins, subqueries, CTEs, inserts with conflict handling) and
// compile them for three dialects without a database; parse the PostgreSQL text back into an AST and print it again.
import { Kysely, DummyDriver, PostgresAdapter, PostgresIntrospector, PostgresQueryCompiler, MysqlAdapter, MysqlIntrospector, MysqlQueryCompiler, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler, sql } from "kysely";
import { parse, toSql, astVisitor } from "pgsql-ast-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const mkdb = (A: any, I: any, C: any) => new Kysely<any>({ dialect: { createAdapter: () => new A(), createDriver: () => new DummyDriver(), createIntrospector: (db: any) => new I(db), createQueryCompiler: () => new C() } });
const dbs = [mkdb(PostgresAdapter, PostgresIntrospector, PostgresQueryCompiler), mkdb(MysqlAdapter, MysqlIntrospector, MysqlQueryCompiler), mkdb(SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler)];
const cols = ["id", "name", "email", "age", "city", "score", "created_at"], tables = ["users", "orders", "items", "events"], ops = ["=", "<>", ">", "<=", "like"] as const;
let h = 231, acc = 0, nodes = 0;
for (let i = 0; i < 1200; i++) {
  let s = "", pgText = "";
  for (let d = 0; d < 3; d++) {
    const db = dbs[d], t = tables[i % 4], t2 = tables[(i + 1) % 4]; let q: any;
    switch (i % 6) {
      case 0: q = db.selectFrom(t).select([cols[i % 7], cols[(i + 2) % 7] + " as c2"]).where(cols[i % 5], ops[i % 5], i % 5 == 4 ? "%" + word() + "%" : i).where((eb: any) => eb.or([eb("age", ">", i % 90), eb("city", "in", [word(), word()])])).orderBy(cols[i % 7], i % 2 ? "desc" : "asc").limit(10 + i % 50).offset(i % 7); break;
      case 1: q = db.selectFrom(t + " as a").innerJoin(t2 + " as b", "a.id", "b." + t.slice(0, -1) + "_id").leftJoin("events as e", (j: any) => j.onRef("e.id", "=", "a.id").on("e.score", ">", i)).select(["a.id", "b.name", (eb: any) => eb.fn.count("e.id").as("n"), (eb: any) => eb.fn.max("b.score").as("top")]).groupBy(["a.id", "b.name"]).having((eb: any) => eb.fn.count("e.id"), ">", i % 5); break;
      case 2: q = db.insertInto(t).values([{ name: word(), age: i % 80, city: word() }, { name: word(), age: 1, city: null }]); if (d != 1) q = q.onConflict((oc: any) => oc.column("name").doUpdateSet({ age: (eb: any) => eb.ref("excluded.age") })); break;
      case 3: q = db.updateTable(t).set({ score: (eb: any) => eb("score", "+", i % 10), city: word() }).where("id", "in", db.selectFrom(t2).select("id").where("age", "<", i % 60)).where(sql`lower(name)`, "=", word()); break;
      case 4: q = db.with("recent", (qb: any) => qb.selectFrom(t).select(["id", "score"]).where("created_at", ">", "2020-01-0" + (1 + i % 9))).selectFrom("recent").select((eb: any) => [eb.fn.avg("score").as("avg"), eb.case().when("score", ">", 50).then("hi").else("lo").end().as("band")]).groupBy("score").distinct(); break;
      default: q = db.deleteFrom(t).where((eb: any) => eb.and([eb.between("age", i % 30, 60 + i % 30), eb.not(eb.exists(eb.selectFrom(t2).select("id").whereRef(t2 + ".id", "=", t + ".id")))])); break;
    }
    const c = q.compile(); s += c.sql + "|" + JSON.stringify(c.parameters) + "\n"; if (d == 0) pgText = c.sql;
  }
  const ast = parse(pgText.replace(/\$\d+/g, "42")); let n = 0; const v = astVisitor(m => ({ ref: r => { n++; return m.super().ref(r); }, binary: b => { n++; return m.super().binary(b); }, tableRef: r => { n++; } })); v.statement(ast[0]); nodes += n; const back = toSql.statement(ast[0]); s += ast[0].type + ":" + n + ":" + back;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "nodes", nodes, "hash", h);
