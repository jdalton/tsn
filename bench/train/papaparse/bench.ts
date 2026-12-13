// papaparse: generate CSV text (quoted fields, embedded delimiters / newlines / quotes, numbers), parse it with and without
// a header row, with dynamic typing, a transform and a step callback, guess the delimiter, and unparse the rows again.
import Papa from "papaparse";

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
    case 4: return rnd(5) == 0 ? '"say ""' + word() + '""\nnext line"' : word() + " " + word();
    default: return rnd(2) == 0 ? "true" : "false";
  }
}
function csv(rows: number, delim: string): string {
  const lines = ["id" + delim + "price" + delim + "name" + delim + "pair" + delim + "note" + delim + "flag"];
  for (let r = 0; r < rows; r++) { const f: string[] = []; for (let c = 0; c < 6; c++) f.push(field(c)); lines.push(f.join(delim)); }
  return lines.join("\n") + "\n";
}
let h = 5, rows = 0, sum = 0, bytes = 0;
for (let i = 0; i < 100; i++) {
  const text = csv(800, i % 4 == 3 ? ";" : i % 4 == 2 ? "\t" : ",");
  const a = Papa.parse<any>(text, { header: true, dynamicTyping: true, skipEmptyLines: true });
  rows += a.data.length; h = hash(h, a.meta.delimiter + a.meta.fields!.join("|") + a.errors.length);
  for (const r of a.data) { sum += r.id + r.price + (r.flag ? 1 : 0); h = hash(h, r.note); }
  const b = Papa.parse<string[]>(text, { transform: (v: string) => v.toUpperCase() });
  for (const r of b.data) if (r.length > 3) h = hash(h, r[3]);
  let steps = 0;
  Papa.parse(text, { header: true, step: (res: any) => { steps += Object.keys(res.data).length; }, complete: () => { rows += steps; } });
  const out = Papa.unparse(a.data.slice(0, 300), { quotes: i % 2 == 0, delimiter: i % 3 == 0 ? "|" : ",", newline: "\r\n" });
  bytes += out.length; h = hash(h, out);
  const out2 = Papa.unparse({ fields: ["a", "b", "c"], data: b.data.slice(1, 200).map((r: string[]) => [r[0], r[2], r[4]]) });
  bytes += out2.length; h = hash(h, out2);
}
console.log("rows", rows, "sum", Math.round(sum), "bytes", bytes, "hash", h);
