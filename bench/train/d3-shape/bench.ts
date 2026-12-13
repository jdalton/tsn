// d3-shape (+ d3-path): SVG paths for generated series: lines with many curves, areas with gaps, arcs and pies with padding
// and corner radii, stacks with offsets and orders, symbols and links. (With d3-hierarchy: bench/train/d3-hierarchy.)
import { line, area, arc, pie, stack, symbol, symbols, linkHorizontal, curveBasis, curveCardinal, curveMonotoneX, curveStep, curveCatmullRom, curveNatural, curveLinearClosed, stackOffsetExpand, stackOffsetWiggle, stackOrderDescending } from "d3-shape";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: number) => (Number.isNaN(x) ? "nan" : x.toFixed(3));
const curves = [curveBasis, curveCardinal.tension(0.3), curveMonotoneX, curveStep, curveCatmullRom.alpha(0.5), curveNatural, curveLinearClosed];
let h = 121, bytes = 0;
for (let i = 0; i < 4000; i++) {
  const pts: [number, number][] = []; let y = 100; for (let k = 0; k < 40; k++) { y += rnd(41) - 20; pts.push([k * 12, y]); }
  const ln = line().curve(curves[i % curves.length])(pts)!, ar = area<[number, number]>().x(d => d[0]).y0(300).y1(d => d[1]).curve(curves[(i + 2) % 6]).defined((_d, k) => k % 13 != 12)(pts)!;
  const vals = [1 + rnd(50), 1 + rnd(50), 1 + rnd(50), 1 + rnd(50), 1 + rnd(50)], arcs = pie<number>().padAngle(0.02).sortValues((a, b) => a - b)(vals), ag = arc<any>().innerRadius(40).outerRadius(100 + (i % 3) * 10).cornerRadius(i % 4);
  let paths = ln + ar; for (const a of arcs) paths += ag(a) + ag.centroid(a).map(f).join(",");
  const series = stack<any>().keys(["a", "b", "c"]).offset(i % 2 ? stackOffsetExpand : stackOffsetWiggle).order(stackOrderDescending)(pts.slice(0, 12).map(p => ({ a: p[1] & 31, b: rnd(30), c: 5 + rnd(9) })));
  paths += series.map(sr => sr.map(d => f(d[0]) + f(d[1])).join("")).join("|") + symbol().type(symbols[i % symbols.length]).size(64 + i % 50)() + linkHorizontal()({ source: pts[0], target: pts[9] } as any);
  bytes += paths.length; h = hash(h, paths);
}
console.log("bytes", bytes, "hash", h);
