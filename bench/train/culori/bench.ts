// culori: parse generated CSS colours, convert them between spaces (rgb, hsl, lab, lch, oklab, oklch, p3, xyz), interpolate
// and sample scales, measure differences (Euclidean, CIEDE2000), map to gamut, blend and format.
import { parse, converter, formatHex, formatHex8, formatRgb, formatHsl, formatCss, interpolate, samples, differenceEuclidean, differenceCiede2000, nearest, clampChroma, displayable, wcagContrast, wcagLuminance, blend, average, filterBrightness, filterSaturate, colorsNamed, round, toGamut, interpolatorSplineNatural, fixupHueLonger, easingSmoothstep } from "culori";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = Object.keys(colorsNamed), spaces = ["rgb", "hsl", "lab", "lch", "oklab", "oklch", "p3", "xyz65", "hwb", "lrgb", "luv", "hsv"], conv = spaces.map(s => converter(s as any)), r4 = round(4);
const css = () => { switch (rnd(9)) { case 0: return "#" + (rnd(0xffffff) | 0x1000000).toString(16).slice(1); case 1: return "rgb(" + rnd(256) + " " + rnd(256) + " " + rnd(256) + " / " + rnd(100) + "%)"; case 2: return "hsl(" + rnd(360) + "deg " + rnd(100) + "% " + rnd(100) + "%)"; case 3: return names[rnd(names.length)]; case 4: return "lab(" + rnd(100) + "% " + (rnd(160) - 80) + " " + (rnd(160) - 80) + ")"; case 5: return "oklch(" + rnd(100) + "% 0." + rnd(40) + " " + rnd(360) + ")"; case 6: return "#" + (rnd(0xfff) | 0x1000).toString(16).slice(1); case 7: return "color(display-p3 0." + rnd(99) + " 0." + rnd(99) + " 0." + rnd(99) + ")"; default: return "hwb(" + rnd(360) + " " + rnd(50) + "% " + rnd(50) + "%)"; } };
const nearestNamed = nearest(names, differenceEuclidean("lab")), de = differenceCiede2000(), deOk = differenceEuclidean("oklab"), bright = filterBrightness(1.2, "lrgb"), sat = filterSaturate(0.7), gamut = toGamut("rgb", "oklch");
let h = 189, acc = 0;
for (let i = 0; i < 9000; i++) {
  const a = parse(css())!, b = parse(css())!, k = i % spaces.length, ca: any = r4(conv[k](a)), t = rnd(100) / 100;
  let s = formatHex(a) + formatRgb(b) + formatHsl(a) + formatCss(ca) + (i % 3 == 0 ? formatHex8(b) : "");
  const it = interpolate([a, b, "white"], ["oklch", "lab", "rgb", "hsl", "lch"][i % 5] as any), mid = it(t); s += formatHex(mid) + de(a, b).toFixed(4) + deOk(a, b).toFixed(5) + wcagContrast(a, b).toFixed(3) + wcagLuminance(a).toFixed(4) + (displayable(ca) ? "d" : "n");
  if (i % 4 == 0) s += formatHex(clampChroma(conv[5](a), "oklch")) + formatHex(gamut(ca)) + formatHex(blend([a, { ...b, alpha: 0.5 }], ["multiply", "screen", "overlay", "difference"][i % 16 / 4 | 0] as any)) + formatHex(average([a, b], "lrgb")) + formatHex(bright(a)) + formatHex(sat(b));
  if (i % 20 == 0) { s += nearestNamed(a, 3).join() + samples(5).map(interpolate([a, easingSmoothstep, b], "lch", { h: { fixup: fixupHueLonger } })).map(formatHex).join("") + formatHex(interpolate([a, b, "red", "blue"], "rgb", { r: interpolatorSplineNatural, g: interpolatorSplineNatural, b: interpolatorSplineNatural } as any)(t)); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
