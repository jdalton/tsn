// d3-hierarchy + d3-shape: lay out generated trees (tree, cluster, treemap with several tilings, pack, partition, stratify)
// and generate SVG paths. (d3-hierarchy's pack reads a `var` assigned before its declaration statement:
// tests/v2/v2_compat_01_var_after_use.ts.) The d3-shape half is bench/train/d3-shape.
import { hierarchy, tree, cluster, treemap, treemapSquarify, treemapBinary, treemapSlice, treemapDice, pack, partition, stratify } from "d3-hierarchy";
import { line, area, arc, pie, stack, symbol, symbols, linkHorizontal, curveBasis, curveCardinal, curveMonotoneX, curveStep, curveCatmullRom, curveNatural, curveLinearClosed, stackOffsetExpand, stackOffsetWiggle, stackOrderDescending } from "d3-shape";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function node(d: number): any { const n: any = { name: word() + rnd(999), value: 1 + rnd(1000) }; if (d < 4 && rnd(d + 2) < 2) { n.children = []; const k = 1 + rnd(6); for (let i = 0; i < k; i++) n.children.push(node(d + 1)); } return n; }
const f = (x: number) => (Number.isNaN(x) ? "nan" : x.toFixed(3));
const tilings = [treemapSquarify, treemapBinary, treemapSlice, treemapDice, treemapSquarify.ratio(1)], curves = [curveBasis, curveCardinal.tension(0.3), curveMonotoneX, curveStep, curveCatmullRom.alpha(0.5), curveNatural, curveLinearClosed];
let h = 121, nodes = 0, bytes = 0;
for (let i = 0; i < 1000; i++) {
  const data = { name: "root", children: [node(1), node(1), node(1)] };
  const root = hierarchy(data).sum((d: any) => (d.children ? 0 : d.value)).sort((a: any, b: any) => b.value - a.value || (a.data.name < b.data.name ? -1 : 1)); nodes += root.descendants().length;
  const t = tree<any>().size([800, 400]).separation((a: any, b: any) => (a.parent == b.parent ? 1 : 2))(root), c = cluster<any>().nodeSize([10, 40])(hierarchy(data));
  let s = ""; t.each((n: any) => { if (n.depth == 2) s += f(n.x) + "," + f(n.y) + ";"; }); s += f(c.leaves()[0].x) + root.height + ":" + root.leaves().length + ":" + root.links().length + ":" + root.path(root.leaves()[0]).length;
  const tm = treemap<any>().tile(tilings[i % 5]).size([960, 500]).paddingInner(2).paddingTop(8).round(i % 2 == 0)(hierarchy(data).sum((d: any) => d.value)); tm.eachAfter((n: any) => { if (n.depth == 1) s += f(n.x0) + "," + f(n.y1) + ";"; });
  const pk = pack<any>().size([500, 500]).padding(3)(hierarchy(data).sum((d: any) => d.value).sort((a: any, b: any) => b.value - a.value)); s += f(pk.r) + f(pk.children![0].r) + f(pk.leaves()[0].x);
  const pt = partition<any>().size([2 * Math.PI, 300])(hierarchy(data).count()); s += f(pt.children![1].x0) + pt.value;
  const flat = root.descendants().map((n: any, k: number) => ({ id: "n" + k, parent: n.parent ? "n" + root.descendants().indexOf(n.parent) : "" })).slice(0, 40).filter((r: any, k: number, a: any[]) => k == 0 || a.findIndex(x => x.id == r.parent) >= 0);
  const st = stratify<any>().id((d: any) => d.id).parentId((d: any) => d.parent)(flat); s += st.descendants().length + ":" + st.height;
  h = hash(h, s);
  const pts: [number, number][] = []; let y = 100; for (let k = 0; k < 40; k++) { y += rnd(41) - 20; pts.push([k * 12, y]); }
  const ln = line().curve(curves[i % curves.length])(pts)!, ar = area<[number, number]>().x(d => d[0]).y0(300).y1(d => d[1]).curve(curves[(i + 2) % 6]).defined((_d, k) => k % 13 != 12)(pts)!;
  const vals = [1 + rnd(50), 1 + rnd(50), 1 + rnd(50), 1 + rnd(50), 1 + rnd(50)], arcs = pie<number>().padAngle(0.02).sortValues((a, b) => a - b)(vals), ag = arc<any>().innerRadius(40).outerRadius(100 + (i % 3) * 10).cornerRadius(i % 4);
  let paths = ln + ar; for (const a of arcs) paths += ag(a) + ag.centroid(a).map(f).join(",");
  const series = stack<any>().keys(["a", "b", "c"]).offset(i % 2 ? stackOffsetExpand : stackOffsetWiggle).order(stackOrderDescending)(pts.slice(0, 12).map(p => ({ a: p[1] & 31, b: rnd(30), c: 5 + rnd(9) })));
  paths += series.map(sr => sr.map(d => f(d[0]) + f(d[1])).join("")).join("|") + symbol().type(symbols[i % symbols.length]).size(64 + i % 50)() + linkHorizontal()({ source: pts[0], target: pts[9] } as any);
  bytes += paths.length; h = hash(h, paths);
}
console.log("nodes", nodes, "bytes", bytes, "hash", h);
