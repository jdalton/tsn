// chroma-js: parse generated colours in many notations, convert between spaces (rgb, hsl, lab, lch, oklab, cmyk, temperature),
// mix / blend / darken / saturate, compute contrast and deltaE, and build scales (domains, classes, modes, bezier, cubehelix).
import chroma from "chroma-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = ["red", "teal", "hotpink", "rebeccapurple", "gold", "navy", "olive", "salmon"], modes: any[] = ["rgb", "lab", "lch", "hsl", "lrgb", "oklab", "oklch", "hcl"], blends: any[] = ["multiply", "screen", "overlay", "darken", "lighten", "dodge", "burn"];
function col(): any { switch (rnd(7)) { case 0: return "#" + (rnd(0xffffff) + 0x1000000).toString(16).slice(1); case 1: return names[rnd(names.length)]; case 2: return "rgb(" + rnd(256) + "," + rnd(256) + "," + rnd(256) + ")"; case 3: return "hsl(" + rnd(360) + "," + rnd(101) + "%," + rnd(101) + "%)"; case 4: return rnd(0xffffff); case 5: return "#" + (rnd(4096) + 4096).toString(16).slice(1); default: return "rgba(" + rnd(256) + "," + rnd(256) + "," + rnd(256) + ",0." + (1 + rnd(9)) + ")"; } }
const r3 = (a: number[]) => a.map(x => (Number.isNaN(x) ? "nan" : x.toFixed(3))).join(",");
let h = 99, acc = 0, valid = 0;
const brewer = chroma.scale("YlGnBu").domain([0, 100]).classes(7), heat = chroma.scale(["#00429d", "#ffffe0", "#93003a"]).mode("lab").correctLightness(), bez = chroma.bezier(["yellow", "red", "black"]).scale().gamma(1.4), cube = chroma.cubehelix().start(200).rotations(-0.35).lightness([0.3, 0.8]).scale();
for (let i = 0; i < 12000; i++) {
  const a = chroma(col()), b = chroma(col()), m = modes[i % modes.length];
  h = hash(h, a.hex() + a.css() + r3(a.lab()) + r3(a.hsl()) + r3(a.lch()) + r3(a.oklab()) + r3(a.cmyk()) + a.luminance().toFixed(5) + a.name());
  const mixed = chroma.mix(a, b, rnd(100) / 100, m), bl = chroma.blend(a.hex(), b.hex(), blends[i % blends.length]);
  h = hash(h, mixed.hex("rgb") + bl.hex() + a.darken(0.7).saturate(1.2).hex() + b.brighten().desaturate(0.5).alpha(0.5).css("hsl") + a.set("hsl.h", "+40").set("lch.c", "*0.8").hex() + chroma.average([a, b, mixed], m).hex());
  acc += Math.round(chroma.contrast(a, b) * 100) + Math.round(chroma.deltaE(a, b)) + Math.round(chroma.distance(a, b, "lab")) + (chroma.valid(i % 3 ? col() : "nope" + i) ? 1 : 0) + Math.round(a.temperature() / 100);
  if (chroma.valid("#" + word().slice(0, 3))) valid++;
  if (i % 4 == 0) { const t = rnd(101); h = hash(h, brewer(t).hex() + heat(t / 100).hex() + bez(t / 100).hex() + cube(t / 100).hex() + chroma.temperature(1000 + t * 200).hex() + chroma.hsl(t * 3.6, 0.7, 0.5).num()); }
}
console.log("acc", acc, "valid", valid, "hash", h, chroma.scale(["white", "black"]).mode("lch").colors(5).join(","), chroma.limits([1, 2, 3, 4, 5, 6, 7, 8, 9, 100], "q", 4).join(","));
