// pretty-ms + timeago.js + compare-versions + gifenc + bmp-js: durations and relative times as text, version comparison,
// GIF quantisation / encoding and BMP encode / decode, over generated inputs. (With lzutf8 and later: ../_fail/lzutf8.)
import prettyMs from "pretty-ms";
import { format as timeago, register } from "timeago.js";
import { compareVersions, compare, satisfies, validate } from "compare-versions";
import * as gifencNs from "gifenc";
import bmpNs from "bmp-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const gifenc: any = (gifencNs as any).GIFEncoder ? gifencNs : (gifencNs as any).default, bmp: any = (bmpNs as any).encode ? bmpNs : (bmpNs as any).default;
const ver = () => rnd(4) + "." + rnd(20) + "." + rnd(30) + (rnd(5) == 0 ? "-" + ["alpha", "beta", "rc"][rnd(3)] + "." + rnd(5) : "");
const sum = (u: ArrayLike<number>) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 266, acc = 0;
for (let i = 0; i < 2600; i++) {
  const ms = rnd(10) == 0 ? rnd(1e10) : rnd(4e6) * (1 + rnd(50)), ref = Date.UTC(2024, 5, 15, 12), then = ref - (rnd(2) ? 1 : -1) * rnd(4e9) * (1 + rnd(20)), a = ver(), b = ver();
  let s = prettyMs(ms) + "|" + prettyMs(ms, { verbose: true, unitCount: 2 }) + "|" + prettyMs(ms + 0.5, { compact: i % 2 == 0, secondsDecimalDigits: 2 }) + "|" + prettyMs(ms, { colonNotation: true }) + "|" + prettyMs(ms % 5000, { formatSubMilliseconds: true, keepDecimalsOnWholeSeconds: true }) + "|" + timeago(then, "en_US", { relativeDate: ref }) + "|" + timeago(then, "zh_CN", { relativeDate: ref });
  s += "|" + compareVersions(a, b) + compare(a, b, ">=") + satisfies(a, "^" + b.split("-")[0]) + satisfies(a, "~1." + rnd(20) + ".0") + validate(a + (i % 7 ? "" : "x")) + [a, b, ver(), ver()].sort(compareVersions).join(",");
  if (i % 40 == 0) { const W = 48, H = 32, rgba = new Uint8Array(W * H * 4); for (let p = 0; p < W * H; p++) { rgba[p * 4] = (p * 7 + i) & 255; rgba[p * 4 + 1] = (p >> 3) & 255; rgba[p * 4 + 2] = rnd(4) * 60; rgba[p * 4 + 3] = 255; } const pal = gifenc.quantize(rgba, 16 + (i % 3) * 24, { format: i % 80 == 0 ? "rgb565" : "rgb444" }), idx = gifenc.applyPalette(rgba, pal), g = gifenc.GIFEncoder(); g.writeFrame(idx, W, H, { palette: pal, delay: 50 }); g.writeFrame(idx, W, H, { delay: 80 }); g.finish(); const gb = g.bytes(), near = gifenc.nearestColorIndex(pal, [200, 10, 10]), be = bmp.encode({ data: Buffer.from(rgba), width: W, height: H }), bd = bmp.decode(be.data); s += "|" + pal.length + ":" + sum(idx) + ":" + gb.length + ":" + sum(gb) + ":" + near + ":" + be.data.length + ":" + sum(be.data.subarray(0, 200)) + ":" + bd.width + "x" + bd.height + ":" + sum(bd.data.subarray(0, 400)); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
