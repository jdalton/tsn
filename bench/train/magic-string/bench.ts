// magic-string: edit generated source files as a bundler plugin would: overwrite ranges, prepend / append, remove, move,
// indent, trim, clone, bundle several files and generate source maps (the VLQ mappings string is hashed).
import MagicString, { Bundle } from "magic-string";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function file(n: number): string { let s = "// file " + n + "\n"; for (let i = 0; i < 80; i++) s += "export const " + word() + "_" + i + " = " + (rnd(3) == 0 ? "\"" + word() + "\"" : rnd(1000)) + "; // " + word() + "\nfunction " + word() + i + "(a, b) {\n  return a + b * " + rnd(9) + ";\n}\n"; return s; }
let h = 68, bytes = 0, maps = 0;
for (let i = 0; i < 200; i++) {
  const src = file(i);
  const ms = new MagicString(src, { filename: "f" + i + ".js" });
  const re = /export const (\w+) = ([^;]+);/g; let m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(src))) {
    const at = m.index; k++;
    if (k % 3 == 0) ms.overwrite(at, at + 12, "var"); else if (k % 3 == 1) ms.remove(at, at + 7);
    if (k % 5 == 0) ms.appendLeft(at + m[0].length, " /* edited */"); if (k % 7 == 0) ms.prependRight(at, "/*@__PURE__*/ ");
    if (k % 11 == 0) ms.update(at + m[0].length - 1 - m[2].length, at + m[0].length - 1, "(" + m[2] + ")");
  }
  const fn = src.indexOf("function ", 2000), fnEnd = src.indexOf("}\n", fn) + 2; if (fn > 0 && fnEnd > fn) ms.move(fn, fnEnd, 9);
  ms.prepend("\"use strict\";\n").append("\nexport default " + i + ";\n").indent("  ", { exclude: [[0, 9]] }).trimLines();
  ms.replaceAll("return a", "return (a)").replace(/b \* (\d)/, "b << $1");
  const out = ms.toString(); bytes += out.length; h = hash(h, out.slice(0, 500) + out.length);
  const map = ms.generateMap({ source: "f" + i + ".js", file: "f" + i + ".out.js", includeContent: i % 4 == 0, hires: i % 3 == 0 ? true : i % 3 == 1 ? "boundary" : false });
  maps += map.mappings.length; h = hash(h, map.mappings.slice(0, 400) + map.toString().length + map.names.length);
  const cl = ms.clone().remove(0, 9); bytes += cl.length() + (ms.hasChanged() ? 1 : 0) + (cl.isEmpty() ? 1 : 0) + cl.lastLine().length;
  if (i % 6 == 0) { const b = new Bundle({ separator: "\n;\n" }); b.addSource({ filename: "a.js", content: new MagicString(src.slice(0, 3000)) }).addSource({ filename: "b.js", content: ms }); b.indent().prepend("(function () {\n").append("\n})();");
    const bo = b.toString(), bm = b.generateMap({ file: "bundle.js", hires: true }); bytes += bo.length; maps += bm.mappings.length; h = hash(h, bm.mappings.slice(-300) + bm.sources.join()); }
}
console.log("bytes", bytes, "maps", maps, "hash", h);
