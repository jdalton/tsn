// path-browserify: the POSIX path functions in JavaScript (normalize / join / resolve / relative / basename / dirname / extname / parse / format) over generated paths.
import path from "path-browserify";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const segs = ["a", "b", "..", ".", "src", "lib", "x.js", "y.tar.gz", "", "index.ts", "..", ".hidden"];
function p(): string { let s = rnd(2) ? "/" : ""; for (let i = 0, n = 1 + rnd(8); i < n; i++) s += segs[rnd(segs.length)] + "/".repeat(1 + rnd(2)); return rnd(2) ? s.replace(/\/+$/, "") : s; }
let h = 1, acc = 0;
for (let i = 0; i < 60000; i++) {
  const a = p(), b = p();
  const o = [path.normalize(a), path.join(a, b), path.resolve("/root", a, b), path.relative("/" + a, "/" + b), path.basename(a), path.basename(b, ".js"), path.dirname(a), path.extname(b), JSON.stringify(path.parse(a)), path.format({ dir: path.dirname(a), base: path.basename(b) }), String(path.isAbsolute(a))];
  for (const s of o) { acc += s.length; h = hash(h, s); }
}
console.log("acc", acc, "hash", h, path.sep, path.delimiter);
