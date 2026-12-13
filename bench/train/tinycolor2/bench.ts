// tinycolor2: parse generated colours in every notation (hex, rgb, hsl, hsv, names, percentages), convert between models,
// modify (lighten, darken, saturate, spin, mix), build palettes and pick readable combinations.
import tinycolor from "tinycolor2";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = ["red", "rebeccapurple", "teal", "goldenrod", "aliceblue", "transparent", "navy", "salmon", "notacolor"];
function color(): any {
  switch (rnd(9)) {
    case 0: return "#" + (0x1000000 + rnd(0xffffff)).toString(16).slice(1);
    case 1: return "#" + (0x1000 + rnd(0xfff)).toString(16).slice(1);
    case 2: return "rgb(" + rnd(256) + ", " + rnd(256) + ", " + rnd(256) + ")";
    case 3: return "rgba(" + rnd(256) + "," + rnd(256) + "," + rnd(256) + ", 0." + rnd(10) + ")";
    case 4: return "hsl(" + rnd(360) + ", " + rnd(101) + "%, " + rnd(101) + "%)";
    case 5: return "hsva(" + rnd(360) + ", " + rnd(101) + "%, " + rnd(101) + "%, ." + rnd(10) + ")";
    case 6: return names[rnd(names.length)];
    case 7: return { r: rnd(256), g: rnd(256), b: rnd(256), a: rnd(11) / 10 };
    default: return { h: rnd(360), s: rnd(101) / 100, v: rnd(101) / 100 };
  }
}
let h = 42, acc = 0, valid = 0;
for (let i = 0; i < 20000; i++) {
  const c = tinycolor(color());
  if (!c.isValid()) continue;
  valid++;
  const d = c.clone().lighten(rnd(20)).saturate(rnd(30)).spin(rnd(360) - 180), e = tinycolor.mix(c, d, rnd(101));
  acc += c.getBrightness() + Math.round(c.getLuminance() * 1000) + (d.isDark() ? 1 : 0) + Math.round(tinycolor.readability(c, e) * 100) + (tinycolor.equals(c, c.toHexString()) ? 1 : 0) + c.getAlpha();
  h = hash(h, c.toHexString() + c.toRgbString() + d.toHslString() + e.toHsvString() + c.toHex8String() + c.toString(i % 2 == 0 ? "prgb" : "name") + c.getFormat() + (c.toName() || "-") + c.toPercentageRgbString());
  if (i % 8 == 0) {
    const pal = [...c.analogous(5), ...c.triad(), ...c.tetrad(), ...c.monochromatic(4), ...c.splitcomplement(), c.complement(), c.clone().greyscale(), c.clone().desaturate(40).darken(10).brighten(5).setAlpha(0.5)];
    h = hash(h, pal.map((p: any) => p.toHexString()).join());
    h = hash(h, tinycolor.mostReadable(c, pal, { includeFallbackColors: i % 16 == 0, level: "AAA", size: "small" }).toHexString() + tinycolor.isReadable(c, pal[2], { level: "AA", size: "large" }));
  }
}
console.log("valid", valid, "acc", Math.round(acc * 100) / 100, "hash", h, tinycolor.fromRatio({ r: 0.5, g: 0.25, b: 1 }).toHexString());
