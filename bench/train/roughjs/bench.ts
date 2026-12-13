// roughjs: the hand-drawn-style generator (no canvas): lines, rectangles, ellipses, arcs, polygons, curves and SVG
// paths with hachure / zigzag / cross-hatch / dashed fills (not "dots": that filler calls Math.random()), from a fixed seed, turned into path data.
import roughNs from "roughjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const rough: any = (roughNs as any).generator ? roughNs : (roughNs as any).default, fills = ["hachure", "solid", "zigzag", "cross-hatch", "dashed", "zigzag-line"];
let h = 298, ops = 0;
for (let i = 0; i < 90; i++) {
  const gen = rough.generator({ options: { seed: 1 + i, roughness: 0.5 + (i % 5) / 2, bowing: i % 3 } }), o = () => ({ fill: i % 9 == 0 ? undefined : "red", fillStyle: fills[rnd(fills.length)], hachureAngle: rnd(180), hachureGap: 4 + rnd(8), strokeWidth: 1 + rnd(3), fillWeight: 1 + rnd(2), curveStepCount: 9, simplification: i % 4 ? 0 : 0.5, disableMultiStroke: i % 6 == 0, preserveVertices: i % 5 == 0 });
  const ds = [gen.line(rnd(100), rnd(100), rnd(400), rnd(400), o()), gen.rectangle(rnd(50), rnd(50), 50 + rnd(200), 50 + rnd(100), o()), gen.ellipse(200, 150, 60 + rnd(200), 40 + rnd(100), o()), gen.circle(rnd(300), rnd(300), 20 + rnd(80), o()), gen.linearPath(Array.from({ length: 5 }, () => [rnd(400), rnd(300)]), o()), gen.polygon(Array.from({ length: 3 + rnd(5) }, (_, k) => [200 + Math.round(100 * Math.cos(k)), 150 + Math.round(90 * Math.sin(k * 2))]), o()), gen.arc(200, 150, 180, 120, rnd(314) / 100, 3.2 + rnd(300) / 100, i % 2 == 0, o()), gen.curve(Array.from({ length: 6 }, (_, k) => [k * 60, 100 + rnd(100)]), o()), gen.path("M" + rnd(50) + " 80 C 100 " + rnd(200) + ", 180 20, 250 80 S 300 150, 340 90 Q 360 40 400 100 L 420 " + rnd(100) + " Z", o())];
  let s = ""; for (const d of ds) { const paths = gen.toPaths(d); ops += d.sets.reduce((a: number, set: any) => a + set.ops.length, 0); s += d.shape + ":" + d.sets.map((set: any) => set.type + set.ops.length).join("/") + ":" + paths.length + ":" + hash(0, paths.map((p: any) => p.d + p.stroke + p.fill + p.strokeWidth).join("|")) + ":" + gen.opsToPath(d.sets[0], 2).length + ","; }
  h = hash(h, s);
}
console.log("ops", ops, "hash", h);
