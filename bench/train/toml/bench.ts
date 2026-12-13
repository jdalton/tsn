// @iarna/toml: stringify generated configuration objects (nested tables, arrays of tables, inline values, dates, multi-line
// strings, floats, big integers) to TOML and parse them back; parse hand-shaped documents and count the errors of broken ones.
import TOML from "@iarna/toml";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function val(d: number): any {
  switch (rnd(d > 2 ? 7 : 10)) {
    case 0: return rnd(1000000) - 500000;
    case 1: return rnd(100000) / 128;
    case 2: return word() + " \"" + word() + "\" \\ " + word();
    case 3: return rnd(2) == 0;
    case 4: return new Date(Date.UTC(2000 + rnd(30), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60), rnd(1000)));
    case 5: return [rnd(9), rnd(9), rnd(9)];
    case 6: return word() + "\nline two\n\ttabbed " + word();
    case 7: { const o: any = {}; const n = 1 + rnd(4); for (let i = 0; i < n; i++) o[word() + i] = val(d + 1); return o; }
    case 8: { const a: any[] = []; const n = 1 + rnd(3); for (let i = 0; i < n; i++) a.push({ name: word(), port: 1000 + rnd(9000), tags: [word(), word()], nested: { on: rnd(2) == 0 } }); return a; }
    default: return [word(), word()];
  }
}
function doc(): any { const o: any = { title: word(), "key with space": rnd(99) }; const n = 3 + rnd(6); for (let i = 0; i < n; i++) o[word() + "_" + i] = val(0); return o; }
function shape(x: any): string { if (x instanceof Date) return "D" + x.toISOString(); if (Array.isArray(x)) return "[" + x.map(shape).join(",") + "]"; if (x && typeof x === "object") return "{" + Object.keys(x).sort().map(k => k + ":" + shape(x[k])).join(",") + "}"; return typeof x === "bigint" ? "B" + x : String(x); }
const hand = "# comment\ntitle = 'literal \\ string'\nbig = 9007199254740993\nhex = 0xDEAD_BEEF\noct = 0o755\nbin = 0b1101\nflt = 6.626e-34\ninf = -inf\nodt = 1979-05-27T07:32:00-08:00\nld = 1979-05-27\nlt = 07:32:00.5\n" +
  "multi = \"\"\"\nRoses \\\n   are red\"\"\"\n[server.http]\nhost = \"0.0.0.0\"\nports = [ 80, 443, ]\n[[fruit]]\nname = \"apple\"\n[fruit.physical]\ncolor = \"red\"\n[[fruit.variety]]\nname = \"red delicious\"\n[[fruit]]\nname = \"banana\"\npoint = { x = 1, y = { z = 2 } }\n";
const broken = ["a = ", "[a]\n[a]\n", "x = 1\nx = 2", "s = \"unterminated", "d = 2020-13-45", "[[t]]\n[t]\n", "k = [1, \"two\"", "a.b = 1\na = 2", "n = 01", "= 5"];
let h = 79, bytes = 0, same = 0, errs = 0;
for (let i = 0; i < 4000; i++) {
  const d = doc(), s = TOML.stringify(d); bytes += s.length; h = hash(h, s);
  const back = TOML.parse(s); if (shape(back) === shape(d)) same++;
  if (i % 10 == 0) { const p: any = TOML.parse(hand + "n" + i + " = " + i + "\n"); h = hash(h, shape(p)); }
  try { TOML.parse(broken[i % broken.length] + "\n"); } catch (e: any) { errs++; h = hash(h, String(e.line) + ":" + String(e.col)); }
}
console.log("bytes", bytes, "same", same, "errors", errs, "hash", h);
