// sql-formatter + sqlstring: pretty-print generated SQL statements (selects with joins / subqueries / CTEs / window
// functions, DML and DDL) in several dialects and styles, and escape / format generated values into queries.
import { format } from "sql-formatter";
import SqlString from "sqlstring";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const tbl = () => words[rnd(8)] + "s", col = () => words[8 + rnd(12)];
function cond(d: number): string { switch (rnd(d > 2 ? 4 : 7)) { case 0: return "t." + col() + " = " + rnd(1000); case 1: return col() + " like '%" + word() + "%'"; case 2: return col() + " in (" + rnd(9) + ", " + rnd(9) + ", " + rnd(9) + ")"; case 3: return col() + " is not null"; case 4: return "(" + cond(d + 1) + " or " + cond(d + 1) + ")"; case 5: return cond(d + 1) + " and " + cond(d + 1); default: return "exists (select 1 from " + tbl() + " x where x.id = t." + col() + " and " + cond(d + 1) + ")"; } }
function select(d: number): string { return "select " + (rnd(4) == 0 ? "distinct " : "") + "t." + col() + ", count(*) as n, sum(case when " + cond(2) + " then 1 else 0 end) as hits, row_number() over (partition by t." + col() + " order by t." + col() + " desc) rn, coalesce(u." + col() + ", '" + word() + "') " + col() + "_x from " + tbl() + " t " + ["inner", "left", "left outer", "cross"][rnd(4)] + " join " + (d < 2 && rnd(3) == 0 ? "(" + select(d + 1) + ")" : tbl()) + " u on u.id = t." + col() + "_id where " + cond(0) + " group by 1, t." + col() + " having count(*) > " + rnd(9) + " order by n desc, 1 limit " + (1 + rnd(100)) + (rnd(2) ? " offset " + rnd(50) : ""); }
function stmt(): string { switch (rnd(7)) { case 0: return "with recent as (" + select(1) + "), top as (select * from recent where rn <= 3) select * from top union all " + select(1); case 1: return "insert into " + tbl() + " (" + col() + ", " + col() + ", created_at) values (" + rnd(99) + ", '" + word() + "''s', now()), (" + rnd(99) + ", null, now())"; case 2: return "update " + tbl() + " set " + col() + " = " + col() + " + 1, " + col() + " = '" + word() + "' where " + cond(0); case 3: return "delete from " + tbl() + " where " + cond(1) + "; -- cleanup\n" + select(2);
  case 4: return "create table if not exists " + tbl() + " (id bigint primary key, " + col() + " varchar(255) not null default '', " + col() + " decimal(10,2), created_at timestamp, constraint fk foreign key (" + col() + ") references " + tbl() + "(id))"; case 5: return "/* " + word() + " */ alter table " + tbl() + " add column " + col() + " int, drop column " + col(); default: return select(0); } }
const dialects: any[] = ["sql", "postgresql", "mysql", "sqlite", "bigquery", "transactsql"], cases: any[] = ["upper", "lower", "preserve"];
let h = 151, bytes = 0, errs = 0;
for (let i = 0; i < 500; i++) {
  const q = stmt();
  try { const out = format(q, { language: dialects[i % dialects.length], keywordCase: cases[i % 3], tabWidth: 2 + (i % 3), useTabs: i % 7 == 0, linesBetweenQueries: 1 + (i % 2), logicalOperatorNewline: i % 2 ? "before" : "after", expressionWidth: 30 + (i % 5) * 10, indentStyle: i % 4 == 0 ? "tabularLeft" : "standard" }); bytes += out.length; h = hash(h, out); } catch (e: any) { errs++; h = hash(h, String(e.message).slice(0, 40)); }
  for (let k = 0; k < 20; k++) { const vals: any[] = [rnd(1e6), word() + "'; drop table " + tbl() + "; --", [rnd(9), word(), null], { [col()]: word(), [col()]: rnd(99), flag: rnd(2) == 0 }, new Date(Date.UTC(2020 + rnd(5), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60))), Buffer.from(word()), rnd(1000) / 7, undefined, SqlString.raw("NOW()"), [[1, "a"], [2, "b\n\\"]]];
    const s = SqlString.format("select ?? from ?? where a = ? and b in (?) and c = ? or d = ? set ?", [[col(), "t." + col()], tbl(), vals[rnd(10)], vals[2], vals[rnd(10)], vals[4], vals[3]], k % 2 == 0, "Z") + SqlString.escapeId(col() + "`" + k + "." + col(), k % 3 == 0) + SqlString.escape(vals[k % 10], false, "+02:00"); bytes += s.length; if (k % 4 == 0) h = hash(h, s); }
}
console.log("bytes", bytes, "errors", errs, "hash", h);
