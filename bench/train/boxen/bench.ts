// boxen: draw boxes around generated text (border styles, padding, margins, titles, alignment, fixed widths, wide characters).
import boxen from "boxen";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 204, bytes = 0;
const styles = ["single", "double", "round", "bold", "singleDouble", "doubleSingle", "classic", "arrow"];
for (let i = 0; i < 4000; i++) {
  let t = ""; const n = 1 + rnd(4); for (let k = 0; k < n; k++) t += (k ? "\n" : "") + Array.from({ length: 1 + rnd(5) }, word).join(" ") + (rnd(6) == 0 ? " 日本語 ✓" : "");
  const out = boxen(t, { borderStyle: styles[i % styles.length] as any, padding: i % 3 == 0 ? { top: 1, bottom: 0, left: 2, right: 2 } : i % 3, margin: i % 4 == 0 ? 1 : 0, title: i % 2 ? word() : undefined, titleAlignment: ["left", "center", "right"][i % 3] as any, textAlignment: ["left", "center", "right"][(i >> 1) % 3] as any, width: i % 5 == 0 ? 24 + rnd(30) : undefined, dimBorder: false });
  bytes += out.length; h = hash(h, out);
}
console.log("bytes", bytes, "hash", h);
