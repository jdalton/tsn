// sql-formatter + sqlstring: format generated SQL statements for several dialects and option sets (keyword case,
// indentation, tabular style), and escape / interpolate values into query templates.
import { format } from "sql-formatter";
import SqlStringNs from "sqlstring";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const SqlString: any = (SqlStringNs as any).escape ? SqlStringNs : (SqlStringNs as any).default;
const cols = ["id", "name", "email", "age", "city", "score", "created_at"], tabs = ["users", "orders", "items", "events"], dialects = ["sql", "postgresql", "mysql", "sqlite", "bigquery", "transactsql"] as const;
const c = () => cols[rnd(cols.length)], t = () => tabs[rnd(tabs.length)];
function cond(d: number): string { const k = rnd(d > 1 ? 4 : 7); return k == 0 ? c() + " = " + rnd(100) : k == 1 ? c() + " LIKE '%" + word() + "%'" : k == 2 ? c() + " IN (" + rnd(9) + ", " + rnd(9) + ", " + rnd(9) + ")" : k == 3 ? c() + " IS NOT NULL" : k == 4 ? "(" + cond(d + 1) + " AND " + cond(d + 1) + ")" : k == 5 ? cond(d + 1) + " OR " + cond(d + 1) : "EXISTS (SELECT 1 FROM " + t() + " WHERE " + cond(d + 1) + ")"; }
function stmt(): string { const k = rnd(7); switch (k) { case 0: return "select " + c() + ", " + c() + " as x, count(*) over (partition by " + c() + " order by " + c() + " desc) from " + t() + " a left join " + t() + " b on a.id = b." + c() + " where " + cond(0) + " group by 1, 2 having count(*) > " + rnd(9) + " order by " + c() + " limit " + rnd(100) + ";"; case 1: return "INSERT INTO " + t() + " (" + c() + ", " + c() + ") VALUES ('" + word() + "', " + rnd(99) + "), ('" + word() + "''s', NULL);"; case 2: return "update " + t() + " set " + c() + " = " + c() + " + 1, " + c() + " = case when " + cond(1) + " then 'a' when " + cond(1) + " then 'b' else 'c' end where " + cond(0) + ";"; case 3: return "with recent as (select * from " + t() + " where " + cond(1) + "), top as (select " + c() + ", max(" + c() + ") m from recent group by 1) select * from top union all select " + c() + ", 0 from " + t() + ";"; case 4: return "create table " + word() + rnd(99) + " (id integer primary key, " + c() + " varchar(255) not null default 'x', " + c() + " decimal(10, 2), constraint fk foreign key (" + c() + ") references " + t() + " (id) on delete cascade);"; case 5: return "delete from " + t() + " where " + cond(0) + "; -- " + word() + "\n/* block " + word() + " */ select 1;"; default: return "select coalesce(a." + c() + ", b." + c() + ", 'n/a') || '-' || cast(" + c() + " as text), (select avg(" + c() + ") from " + t() + ") from " + t() + " a cross join " + t() + " b where a." + c() + " between " + rnd(50) + " and " + (50 + rnd(50)) + " and b." + c() + " <> ?;"; } }
let h = 271, out = 0;
for (let i = 0; i < 900; i++) {
  const sql = stmt() + (i % 4 == 0 ? "\n" + stmt() : ""); let s = "";
  try { const f1 = format(sql, { language: dialects[i % dialects.length], keywordCase: i % 2 ? "upper" : "lower", tabWidth: 2 + (i % 3), linesBetweenQueries: 1 + i % 2 }), f2 = format(sql, { language: "sql", indentStyle: i % 2 ? "tabularLeft" : "standard", logicalOperatorNewline: i % 3 ? "before" : "after", expressionWidth: 30 + i % 40, denseOperators: i % 5 == 0, newlineBeforeSemicolon: i % 7 == 0 }); out += f1.length + f2.length; s = f1 + "\n--\n" + f2; } catch (e: any) { s = "E" + String(e.message).slice(0, 80); }
  const q = SqlString.format("SELECT ?? FROM ?? WHERE ?? = ? AND name IN (?) AND meta = ? AND at > ? LIMIT ?", [[c(), c()], t(), c(), word() + "'; drop--", [word(), rnd(9), null, true], { a: rnd(9), b: word() + "\\\"" }, new Date(Date.UTC(2020, i % 12, 1 + i % 28, i % 24)), rnd(50)], false, "Z"); s += "|" + q + "|" + SqlString.escapeId("we`ird." + c()) + SqlString.escape([[1, "a"], [2, "b"]]) + SqlString.escape(Buffer.from(word())) + SqlString.raw("NOW()").toSqlString() + SqlString.escape(1e21) + SqlString.escape(undefined);
  h = hash(h, s);
}
console.log("out", out, "hash", h);
