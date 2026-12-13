// csv-parse (sync API): parse generated CSV / TSV text with header columns, casting, comments, quoted multi-line fields,
// escapes, relaxed column counts, from / to line ranges and record callbacks.
import { parse } from "csv-parse/sync";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function field(c: number): string {
  switch (c % 6) {
    case 0: return String(rnd(1000000));
    case 1: return (rnd(100000) / 100).toFixed(2);
    case 2: return word();
    case 3: return '"' + word() + ", " + word() + '"';
    case 4: return rnd(5) == 0 ? '"say ""' + word() + '""\nnext line"' : " " + word() + " " + word() + " ";
    default: return rnd(2) == 0 ? "2026-01-" + (10 + rnd(18)) : "";
  }
}
function csv(rows: number, delim: string): string {
  const lines = ["id" + delim + "price" + delim + "name" + delim + "pair" + delim + "note" + delim + "date"];
  for (let r = 0; r < rows; r++) { if (r % 40 == 7) lines.push("# comment " + word()); const f: string[] = []; const n = r % 53 == 0 ? 5 : 6; for (let c = 0; c < n; c++) f.push(field(c)); lines.push(f.join(delim)); }
  return lines.join("\n") + "\n";
}
let h = 38, rows = 0, sum = 0, skipped = 0;
for (let i = 0; i < 50; i++) {
  const d = i % 3 == 2 ? "\t" : i % 3 == 1 ? ";" : ",";
  const text = csv(600, d);
  const a: any[] = parse(text, { columns: true, delimiter: d, comment: "#", cast: true, trim: true, skip_empty_lines: true, relax_column_count: true });
  rows += a.length; for (const r of a) { sum += r.id + r.price; h = hash(h, r.name + "|" + r.note + "|" + String(r.date)); }
  const b: string[][] = parse(text, { delimiter: d, comment: "#", from_line: 2, to_line: 300, relax_column_count: true, on_record: (rec: string[], ctx: any) => (ctx.lines % 9 == 0 ? null : rec.slice(0, 4)) });
  rows += b.length; for (const r of b) h = hash(h, r[3] ?? "");
  const c: any[] = parse(text, { columns: (hdr: string[]) => hdr.map((x) => x.toUpperCase()), delimiter: d, comment: "#", skip_records_with_error: true, on_skip: () => { skipped++; }, cast: (v: string, ctx: any) => (ctx.column === "ID" ? Number(v) : v), info: i % 5 == 0, raw: i % 5 == 0 });
  rows += c.length; h = hash(h, JSON.stringify(c[c.length - 1]).slice(0, 200));
  const obj: any = parse(text, { columns: true, delimiter: d, comment: "#", relax_column_count: true, objname: "id", to: 100 });
  rows += Object.keys(obj).length;
}
let errs = 0;
for (const bad of ['a,b\n"x,y\n', "a,b\n1,2,3\n", 'a,b\n1,"2"x\n']) { try { parse(bad, { columns: true }); } catch (e: any) { errs++; h = hash(h, e.code); } }
console.log("rows", rows, "sum", Math.round(sum), "skipped", skipped, "errs", errs, "hash", h);
