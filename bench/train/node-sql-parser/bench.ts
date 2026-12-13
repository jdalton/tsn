// node-sql-parser: parse generated SQL (MySQL dialect) to an AST, walk it, and print it back (astify / sqlify / tableList / columnList).
import sqlp from "node-sql-parser";
const { Parser } = sqlp as any;
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const parser = new Parser();
const tables = ["users", "orders", "items", "events", "logs"], cols = ["id", "name", "price", "qty", "created", "status", "total"];
function pick(a: string[]): string { return a[rnd(a.length)]; }
function expr(d: number): string { const r = rnd(d > 2 ? 4 : 9); if (r == 0) return pick(cols); if (r == 1) return String(rnd(1000)); if (r == 2) return "'" + pick(["a", "b", "open", "closed"]) + "'"; if (r == 3) return pick(tables) + "." + pick(cols); if (r < 6) return "(" + expr(d + 1) + " " + pick(["+", "-", "*", "/", "=", ">", "<", "<>"]) + " " + expr(d + 1) + ")"; if (r == 6) return pick(["COUNT", "SUM", "MAX", "MIN", "COALESCE"]) + "(" + expr(d + 1) + ")"; if (r == 7) return "CASE WHEN " + expr(d + 1) + " > 3 THEN " + expr(d + 1) + " ELSE " + expr(d + 1) + " END"; return expr(d + 1) + " IN (" + [1, 2, 3].map(() => rnd(50)).join(", ") + ")"; }
function select(): string { const t = pick(tables), u = pick(tables); let s = "SELECT " + [0, 1, 2].slice(0, 1 + rnd(3)).map(() => expr(1) + (rnd(2) ? " AS c" + rnd(9) : "")).join(", ") + " FROM " + t + " " + (rnd(2) ? "LEFT JOIN " + u + " ON " + t + ".id = " + u + ".id " : ""); if (rnd(3)) s += "WHERE " + expr(1) + " AND " + expr(1) + " "; if (rnd(3) == 0) s += "GROUP BY " + pick(cols) + " HAVING " + expr(2) + " "; if (rnd(3) == 0) s += "ORDER BY " + pick(cols) + " DESC "; if (rnd(3) == 0) s += "LIMIT " + rnd(100); return s; }
function stmt(): string { const r = rnd(8); if (r < 5) return select(); if (r == 5) return "INSERT INTO " + pick(tables) + " (id, name) VALUES (" + rnd(99) + ", 'n" + rnd(9) + "'), (" + rnd(99) + ", 'm')"; if (r == 6) return "UPDATE " + pick(tables) + " SET name = 'z', qty = qty + 1 WHERE " + expr(1); return "DELETE FROM " + pick(tables) + " WHERE " + expr(1); }
let h = 3, acc = 0, bad = 0;
for (let i = 0; i < 1600; i++) {
  const sql = stmt();
  try { const ast = parser.astify(sql); const out = parser.sqlify(ast); h = hash(h, out); acc += JSON.stringify(ast).length; const l = parser.tableList(sql); acc += l.length; h = hash(h, parser.columnList(sql).join("|")); } catch (e) { bad++; }
}
console.log("acc", acc, "hash", h, "bad", bad);
