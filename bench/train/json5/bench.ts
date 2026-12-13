// json5: stringify generated nested values as JSON5 (quote styles, indentation), parse them back and compare; parse hand-shaped
// JSON5 text too (comments, single quotes, hex, trailing commas, unquoted keys, Infinity / NaN, line continuations).
import JSON5 from "json5";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function gen(d: number): any {
  const k = rnd(d <= 0 ? 5 : 8);
  switch (k) {
    case 0: return rnd(100000) - 50000;
    case 1: return rnd(100000) / 128;
    case 2: return word() + " " + word() + (rnd(4) == 0 ? "'s \"q\"\n" : "");
    case 3: return rnd(2) == 0;
    case 4: return null;
    case 5: { const a: any[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(gen(d - 1)); return a; }
    default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[rnd(5) == 0 ? word() + "-" + i : word() + i] = gen(d - 1); return o; }
  }
}
let h = 7, bytes = 0, same = 0;
for (let i = 0; i < 4000; i++) {
  const v = gen(4);
  const t = i % 3 == 0 ? JSON5.stringify(v) : i % 3 == 1 ? JSON5.stringify(v, null, 2) : JSON5.stringify(v, { space: "\t", quote: '"' });
  bytes += t.length; h = hash(h, t);
  const back = JSON5.parse(t);
  if (JSON.stringify(back) === JSON.stringify(v)) same++;
}
let acc = 0;
for (let i = 0; i < 4000; i++) {
  const t = "// config " + i + "\n{\n  /* block\n comment */ unquoted: 'single " + word() + "', hex: 0x" + (i * 7919).toString(16) + ", lead: ." + (i % 100) + ", trail: " + i + ".,\n" +
    "  plus: +" + i + ", inf: -Infinity, nan: NaN, 'multi': 'line \\\n cont', list: [1, 2, " + i + ",], nested: { " + word() + ": [{ a: '\\x41\\u0042' },], },\n}";
  const o = JSON5.parse(t, (k: string, v: any) => (typeof v === "number" && k === "plus" ? v + 1 : v));
  acc += o.hex + o.plus + o.list.length + o.unquoted.length + (o.inf < 0 ? 1 : 0) + (o.nan !== o.nan ? 1 : 0) + o.multi.length + o.lead;
  h = hash(h, Object.keys(o).join());
}
let errs = 0;
for (const bad of ["{a:1,,}", "[1 2]", "{'a' 1}", "0x", "'unterminated", "{a:1}}"]) { try { JSON5.parse(bad); } catch (e: any) { errs++; h = hash(h, String(e.message)); } }
console.log("bytes", bytes, "same", same, "acc", Math.round(acc * 100) / 100, "errs", errs, "hash", h);
