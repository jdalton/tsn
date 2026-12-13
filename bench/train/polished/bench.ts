// polished: colour arithmetic over generated colours: parse, darken / lighten / mix / adjustHue / transparentize, luminance, readable colour, modular scale.
import { parseToRgb, parseToHsl, darken, lighten, mix, adjustHue, transparentize, saturate, desaturate, getLuminance, readableColor, rgba, hsl, tint, shade, invert, grayscale, toColorString, rgb, modularScale, meetsContrastGuidelines } from "polished";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function hex(): string { return "#" + (0x1000000 + rnd(0x1000000)).toString(16).slice(1); }
let h = 7, acc = 0;
for (let i = 0; i < 24000; i++) {
  const a = hex(), b = hex(), p = rnd(100) / 100;
  const rgbv = parseToRgb(a), hslv = parseToHsl(b);
  acc += (rgbv.red + hslv.hue) | 0;
  const outs = [darken(p, a), lighten(p, b), mix(p, a, b), adjustHue(rnd(360), a), transparentize(p, b), saturate(p, a), desaturate(p, b), tint(p, a), shade(p, b), invert(a), grayscale(b), readableColor(a), toColorString({ red: rgbv.red, green: rgbv.green, blue: rgbv.blue }), rgba(a, p), rgb(rnd(256), rnd(256), rnd(256)), hsl(rnd(360), p, 0.5)];
  for (const o of outs) h = hash(h, o);
  h = hash(h, getLuminance(a).toFixed(5)); if (meetsContrastGuidelines(a, b).AA) acc++;
}
const scale: string[] = []; for (let i = -4; i < 12; i++) scale.push(String(modularScale(i, "1rem", "majorThird")));
console.log("hash", h, "acc", acc, scale.join(" "));
