// color (+ color-convert, color-string): parse generated colours, convert between models (rgb, hsl, hsv, hwb, cmyk, lab,
// lch, xyz, ansi), manipulate (lighten, darken, saturate, rotate, mix, fade, negate, grayscale) and print them.
import Color from "color";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = ["red", "teal", "hotpink", "rebeccapurple", "gold", "navy", "olive", "salmon"];
function col(): any { switch (rnd(8)) { case 0: return "#" + (rnd(0xffffff) + 0x1000000).toString(16).slice(1); case 1: return names[rnd(names.length)]; case 2: return "rgb(" + rnd(256) + ", " + rnd(256) + ", " + rnd(256) + ")"; case 3: return "hsl(" + rnd(360) + ", " + rnd(101) + "%, " + rnd(101) + "%)"; case 4: return { r: rnd(256), g: rnd(256), b: rnd(256) }; case 5: return "#" + (rnd(4096) + 4096).toString(16).slice(1); case 6: return { h: rnd(360), s: rnd(101), v: rnd(101) }; default: return "rgba(" + rnd(256) + ", " + rnd(256) + ", " + rnd(256) + ", 0." + (1 + rnd(9)) + ")"; } }
const r2 = (a: number[]) => a.map(x => Math.round(x * 100) / 100).join(",");
let h = 122, acc = 0, dark = 0;
for (let i = 0; i < 10000; i++) {
  const a = Color(col()), b = Color(col());
  h = hash(h, a.hex() + a.rgb().string() + a.hsl().round().string() + r2(a.hsv().array()) + r2(a.hwb().array()) + r2(a.cmyk().array()) + r2(a.lab().array()) + r2(a.lch().array()) + r2(a.xyz().array()) + a.ansi256().object().ansi256 + (a.keyword() ?? ""));
  const m = a.mix(b, rnd(100) / 100), x = a.lighten(0.2).saturate(0.3).rotate(40 + rnd(180)), y = b.darken(0.4).desaturate(0.2).fade(0.3).negate();
  h = hash(h, m.hex() + x.hsl().string(1) + y.rgb().string() + a.grayscale().hex() + b.whiten(0.3).blacken(0.1).hexa() + a.alpha(0.5).percentString(1) + a.red(rnd(256)).blue(10).hex() + x.hue() + ":" + Math.round(y.alpha() * 100));
  acc += Math.round(a.contrast(b) * 100) + Math.round(a.luminosity() * 1000) + a.rgbNumber() % 7 + a.level(b).length; if (a.isDark()) dark++; if (m.isLight()) dark--;
}
let bad = 0; try { Color("not a colour"); } catch (e) { bad++; }
console.log("acc", acc, "dark", dark, "bad", bad, "hash", h);
