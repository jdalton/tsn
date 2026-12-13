// ini: build configuration files (sections, nested sections, arrays, quoted values, comments), parse them, change values,
// stringify (plain and with options) and parse again.
import { parse, stringify } from "ini";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function file(n: number): string {
  let s = "; generated " + n + "\nroot = " + word() + "\nport=" + (1000 + rnd(9000)) + "\ndebug = " + (rnd(2) == 0) + "\n";
  for (let i = 0; i < 12; i++) {
    s += "\n[" + word() + i + (rnd(3) == 0 ? "." + word() : "") + "]\n";
    const k = 3 + rnd(8);
    for (let j = 0; j < k; j++) {
      const key = word() + j;
      switch (rnd(6)) {
        case 0: s += key + " = \"quoted " + word() + " ; not a comment\"\n"; break;
        case 1: s += key + "[] = " + word() + "\n" + key + "[] = " + word() + "\n" + key + "[] = " + rnd(100) + "\n"; break;
        case 2: s += "# note " + word() + "\n" + key + "=" + rnd(100000) + "\n"; break;
        case 3: s += key + " = " + word() + "\;escaped " + word() + "\n"; break;
        case 4: s += key + "\n"; break;
        default: s += "  " + key + "   =   " + word() + " " + word() + "  \n";
      }
    }
  }
  return s;
}
let h = 3, keys = 0, bytes = 0;
function count(o: any): number { let n = 0; for (const k in o) { n++; const v = o[k]; if (v && typeof v === "object" && !Array.isArray(v)) n += count(v); else h = hash(h, k + "=" + String(v)); } return n; }
for (let i = 0; i < 2000; i++) {
  const text = file(i);
  const o: any = parse(text);
  keys += count(o);
  o.added = { list: ["a", "b", String(i)], flag: true, n: i, text: "has = and ; and #" };
  const out = i % 2 == 0 ? stringify(o) : stringify(o, { section: "top", whitespace: true, bracketedArray: i % 4 == 1 });
  bytes += out.length; h = hash(h, out);
  const back: any = parse(out);
  keys += count(back);
}
console.log("keys", keys, "bytes", bytes, "hash", h);
