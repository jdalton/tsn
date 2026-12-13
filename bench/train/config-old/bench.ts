// yamljs + toml: the older pure-JavaScript YAML parser / dumper and the PEG-generated TOML parser, over generated
// configuration documents.
import YAMLNs from "yamljs";
import tomlNs from "toml";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const YAML: any = (YAMLNs as any).parse ? YAMLNs : (YAMLNs as any).default, toml: any = (tomlNs as any).parse ? tomlNs : (tomlNs as any).default;
function val(d: number): any { const k = rnd(d > 2 ? 5 : 8); return k == 0 ? rnd(100000) : k == 1 ? rnd(1000) / 8 : k == 2 ? word() + " " + word() : k == 3 ? rnd(2) == 0 : k == 4 ? word() + ": #" + rnd(9) : k == 5 ? Array.from({ length: 1 + rnd(4) }, () => rnd(2) ? rnd(99) : word()) : k == 6 ? obj(d + 1) : [obj(d + 2), obj(d + 2)]; }
function obj(d: number): any { const o: any = {}; for (let i = 1 + rnd(5); i > 0; i--) o[word() + (rnd(3) ? "" : "_" + rnd(9))] = val(d); return o; }
function tomlDoc(i: number): string { let s = "# " + word() + "\ntitle = \"" + word() + " \\\"q\\\" \\u00e9\"\ncount = " + rnd(1e6) + "\nratio = " + (rnd(1000) / 8) + "e" + (rnd(5) - 2) + "\nhex = 0x" + rnd(65536).toString(16) + "\nbig = 1_000_" + (100 + rnd(900)) + "\nenabled = " + (rnd(2) == 0) + "\nwhen = 20" + (10 + rnd(15)) + "-0" + (1 + rnd(9)) + "-1" + rnd(10) + "T0" + rnd(10) + ":30:00Z\nlist = [ " + rnd(9) + ", " + rnd(9) + ",\n  " + rnd(9) + " ]\nmixed = [ [1, 2], [\"a\", \"b\"] ]\npoint = { x = " + rnd(99) + ", y = -" + rnd(99) + ", label = '" + word() + "' }\nmulti = \"\"\"\n" + word() + " \\\n   " + word() + "\"\"\"\nlit = '''" + word() + "\\n'''\n"; for (let k = 0; k < 2 + rnd(4); k++) { s += "\n[" + word() + k + "." + word() + "]\n"; for (let j = 0; j < 1 + rnd(5); j++) s += word() + j + " = " + (rnd(3) == 0 ? "\"" + word() + "\"" : rnd(2) ? rnd(999) : "[" + rnd(9) + ", " + rnd(9) + "]") + "\n"; } for (let k = 0; k < 1 + rnd(3); k++) s += "\n[[servers]]\nname = \"" + word() + "\"\nport = " + (1024 + rnd(60000)) + "\n[servers.meta]\ntag = \"" + word() + "\"\n"; return s + (i % 37 == 0 ? "\nbad = = 1\n" : ""); }
let h = 280, acc = 0, errs = 0;
for (let i = 0; i < 1200; i++) {
  const o = obj(0), y = YAML.stringify(o, 2 + i % 4, 1 + i % 3), back = YAML.parse(y), same = JSON.stringify(back) === JSON.stringify(o); let s = y.length + ":" + same + ":" + YAML.stringify(o, 1).length + ":" + JSON.stringify(YAML.parse("a: &x\n  b: " + i + "\n  c: [1, 2, {d: e}]\nf: *x\ng: |\n  " + word() + "\n  " + word() + "\nh: >\n  folded\n  text\ni: !!str " + rnd(99) + "\nj: ~\nk: 0x1F\nl: 2001-12-14\n"));
  try { const t = toml.parse(tomlDoc(i)); s += "|" + Object.keys(t).length + ":" + JSON.stringify(t).length + ":" + t.count + ":" + t.servers.length + ":" + (t.when instanceof Date ? t.when.toISOString() : t.when) + ":" + t.multi; } catch (e: any) { errs++; s += "|E" + e.line + ":" + e.column + ":" + String(e.message).slice(0, 50); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "errors", errs, "hash", h);
