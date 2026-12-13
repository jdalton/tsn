// d3-delaunay + d3-contour + d3-chord + d3-sankey + d3-random: Delaunay triangulation and Voronoi cells of generated
// points, contour polygons of a scalar field, chord and Sankey diagram layouts, and seeded random distributions.
import { Delaunay } from "d3-delaunay";
import { contours, contourDensity } from "d3-contour";
import { chord, ribbon } from "d3-chord";
import { sankey, sankeyLinkHorizontal, sankeyJustify, sankeyLeft } from "d3-sankey";
import { randomNormal, randomLcg, randomExponential, randomUniform, randomPoisson } from "d3-random";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: number) => (Math.round(x * 1000) / 1000).toString();
let h = 250, acc = 0;
for (let i = 0; i < 120; i++) {
  const lcg = randomLcg(0.1 + i / 100), norm = randomNormal.source(lcg)(200, 60), uni = randomUniform.source(lcg)(0, 400), ex = randomExponential.source(lcg)(0.05), po = randomPoisson.source(lcg)(4);
  const pts: [number, number][] = Array.from({ length: 400 }, () => [norm(), uni()]), dl = Delaunay.from(pts), vor = dl.voronoi([0, 0, 400, 400]); let s = dl.triangles.length + ":" + dl.hull.length + ":" + dl.find(200, 200) + ":" + [...dl.neighbors(7)].join(",");
  let area = 0, cells = 0; for (const cell of vor.cellPolygons()) { cells++; for (let k = 0; k + 1 < cell.length; k++) area += cell[k][0] * cell[k + 1][1] - cell[k + 1][0] * cell[k][1]; } s += ":" + cells + ":" + f(Math.abs(area) / 2) + ":" + vor.render().length + ":" + vor.contains(3, 100, 100) + ":" + dl.renderHull().length;
  const W = 48, H = 36, grid = new Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) grid[y * W + x] = Math.sin(x / (5 + i % 4)) * Math.cos(y / 6) * 50 + ex() % 10; const cs = contours().size([W, H]).thresholds(8)(grid); s += "|" + cs.length + ":" + cs.map(c => c.coordinates.length + "/" + c.coordinates.reduce((t, p) => t + p[0].length, 0)).join(",");
  const dens = contourDensity<[number, number]>().x(d => d[0]).y(d => d[1]).size([400, 400]).bandwidth(18 + i % 5).thresholds(6)(pts); s += "|" + dens.length + ":" + dens.map(d => f(d.value * 1e6) + "/" + d.coordinates.length).join(",");
  const n = 5 + i % 4, m = Array.from({ length: n }, () => Array.from({ length: n }, () => po() * 10 + 1)), ch = chord().padAngle(0.05).sortSubgroups((a, b) => b - a)(m), rb = ribbon().radius(180); s += "|" + ch.length + ":" + ch.groups.map(g => f(g.endAngle - g.startAngle)).join(",") + ":" + (rb(ch[0] as any) as unknown as string).length;
  const nodes = Array.from({ length: 14 }, (_, k) => ({ name: "n" + k })), links: any[] = []; for (let k = 0; k < 14; k++) for (let t = k + 1; t < 14; t++) if ((k * 7 + t * 3 + i) % 5 == 0) links.push({ source: k, target: t, value: 1 + po() }); const sk = sankey<any, any>().nodeWidth(12).nodePadding(8).nodeAlign(i % 2 ? sankeyJustify : sankeyLeft).extent([[0, 0], [600, 300]])({ nodes: nodes.map(d => ({ ...d })), links: links.map(d => ({ ...d })) }), lp = sankeyLinkHorizontal();
  s += "|" + sk.nodes.map((d: any) => d.depth + ":" + f(d.x0) + ":" + f(d.y1 - d.y0)).join(",") + "|" + sk.links.map((l: any) => f(l.width)).join(",") + "|" + (sk.links.length ? (lp(sk.links[0]) as string).length : 0);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
