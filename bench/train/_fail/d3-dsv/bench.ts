// d3-dsv + csv-stringify: format generated rows as CSV / TSV / custom-delimited text and parse them back with row conversion
// and type inference. d3-dsv builds its row objects with `new Function` (EvalError on v2). The csv-stringify half is
// bench/train/csv-stringify.
import { csvFormat, csvParse, csvParseRows, tsvFormat, tsvParse, dsvFormat, autoType, csvFormatRows, csvFormatValue } from "d3-dsv";
import { stringify } from "csv-stringify/sync";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function cell(): any { switch (rnd(9)) { case 0: return rnd(100000); case 1: return rnd(100000) / 64; case 2: return word() + ", " + word(); case 3: return "say \"" + word() + "\""; case 4: return word() + "\n" + word(); case 5: return ""; case 6: return rnd(2) == 0; case 7: return "2024-0" + (1 + rnd(9)) + "-1" + rnd(10); default: return word(); } }
const cols = ["id", "name", "note", "score", "when", "flag", "extra col"];
const psv = dsvFormat("|");
let h = 112, bytes = 0, cells = 0, same = 0;
for (let i = 0; i < 900; i++) {
  const rows: any[] = []; const n = 20 + rnd(60); for (let r = 0; r < n; r++) { const o: any = { id: i * 1000 + r }; for (let c = 1; c < cols.length; c++) o[cols[c]] = cell(); rows.push(o); }
  const csv = csvFormat(rows), tsv = tsvFormat(rows.map(r => ({ ...r, note: String(r.note).replace(/\n/g, " ") })), ["id", "name", "note"]), pipe = psv.format(rows, cols.slice(0, 4));
  bytes += csv.length + tsv.length + pipe.length; h = hash(hash(h, csv), pipe);
  const back = csvParse(csv, autoType), raw = csvParse(csv), rr = csvParseRows(csv, (r, k) => (k == 0 ? null : r.length)), t = tsvParse(tsv, (d: any, k: number) => ({ key: d.id + ":" + k, len: d.name.length })), pp = psv.parseRows(pipe);
  cells += back.length * back.columns.length + rr.length + t.length + pp.length;
  for (let r = 0; r < rows.length; r += 5) { if (String(rows[r].name) === raw[r].name) same++; h = hash(h, String((back[r] as any).score) + typeof (back[r] as any).flag + ((back[r] as any).when instanceof Date ? "D" : "s") + t[r].key); }
  const s2 = stringify(rows, { header: true, columns: ["id", "name", "score", "flag"], quoted_string: i % 2 == 0, delimiter: i % 3 == 0 ? ";" : ",", record_delimiter: i % 4 == 0 ? "windows" : "unix", cast: { boolean: (v: boolean) => (v ? "yes" : "no"), number: (v: number) => v.toFixed(2) } });
  const s3 = stringify(rows.map(r => [r.id, r.note, r.when]), { quoted: i % 2 == 1, escape: "\\", bom: i % 50 == 0, quoted_match: /,/ });
  bytes += s2.length + s3.length; h = hash(hash(h, s2), s3);
  if (i % 20 == 0) h = hash(h, csvFormatRows([[1, "a,b", null as any], ["x\"y", undefined as any, new Date(Date.UTC(2020, 1, 2)) as any]]) + csvFormatValue("q\"r"));
}
console.log("bytes", bytes, "cells", cells, "same", same, "hash", h);
