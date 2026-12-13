// graphlib + dagre + ngraph.graph + ngraph.path: build generated directed graphs; topological sorts, components,
// Dijkstra / Floyd-Warshall, layered graph layout (ranking, ordering, coordinates) and A* / NBA* path finding.
import graphlibNs from "graphlib";
import dagreNs from "dagre";
import createGraphNs from "ngraph.graph";
import pathNs from "ngraph.path";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const graphlib: any = (graphlibNs as any).Graph ? graphlibNs : (graphlibNs as any).default, dagre: any = (dagreNs as any).layout ? dagreNs : (dagreNs as any).default, createGraph: any = (createGraphNs as any).default ?? createGraphNs, path: any = (pathNs as any).aStar ? pathNs : (pathNs as any).default;
let h = 241, acc = 0;
for (let round = 0; round < 16; round++) {
  const n = 40 + rnd(50), g = new graphlib.Graph({ directed: true, multigraph: false, compound: false });
  for (let i = 0; i < n; i++) g.setNode("n" + i, { label: word(), width: 40 + rnd(80), height: 20 + rnd(30) });
  for (let i = 1; i < n; i++) { g.setEdge("n" + rnd(i), "n" + i, { weight: 1 + rnd(9) }); if (rnd(3) == 0) g.setEdge("n" + rnd(i), "n" + i, { weight: 1 + rnd(9) }); }
  const alg = graphlib.alg; let s = alg.isAcyclic(g) + ":" + alg.topsort(g).slice(0, 12).join(",") + ":" + alg.components(g).length + ":" + alg.preorder(g, "n0").length + ":" + alg.postorder(g, "n0").slice(0, 6).join(",");
  const dj = alg.dijkstra(g, "n0", (e: any) => g.edge(e).weight); let far = 0; for (const k in dj) if (dj[k].distance != Infinity) far = Math.max(far, dj[k].distance); s += ":" + far;
  if (round % 4 == 0) { const fw = alg.floydWarshall(g, (e: any) => g.edge(e).weight); s += ":" + fw["n0"]["n" + (n - 1)].distance; }
  g.setEdge("n" + (n - 1), "n" + (n >> 1)); g.setEdge("n" + (n >> 1), "n3"); s += ":" + alg.findCycles(g).length + ":" + alg.tarjan(g).length + ":" + alg.prim(asUndirected(g), (e: any) => 1).edgeCount() + ":" + graphlib.json.write(g).edges.length;
  const d = new dagre.graphlib.Graph(); d.setGraph({ rankdir: round % 2 ? "LR" : "TB", nodesep: 20 + round, ranksep: 40, ranker: ["network-simplex", "tight-tree", "longest-path"][round % 3] }); d.setDefaultEdgeLabel(() => ({}));
  for (const v of g.nodes()) d.setNode(v, { ...g.node(v) }); for (const e of g.edges()) d.setEdge(e.v, e.w, { minlen: 1 + (round & 1), weight: 1 }); dagre.layout(d);
  const gr = d.graph(); s += ":" + Math.round(gr.width) + "x" + Math.round(gr.height); for (let i = 0; i < n; i += 7) { const p = d.node("n" + i); s += ";" + Math.round(p.x) + "," + Math.round(p.y); } let pts = 0; for (const e of d.edges()) pts += d.edge(e).points.length; s += ":" + pts;
  const ng = createGraph(), W = 24, H = 18; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ng.addNode(y * W + x, { x, y, wall: rnd(5) == 0 }); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x + 1 < W) ng.addLink(y * W + x, y * W + x + 1, { w: 1 + rnd(4) }); if (y + 1 < H) ng.addLink(y * W + x, (y + 1) * W + x, { w: 1 + rnd(4) }); }
  const opts = { distance: (_a: any, _b: any, l: any) => l.data.w, heuristic: (a: any, b: any) => Math.abs(a.data.x - b.data.x) + Math.abs(a.data.y - b.data.y), blocked: (a: any, b: any) => a.data.wall || b.data.wall }; const finders = [path.aStar(ng, opts), path.nba(ng, opts), path.aGreedy(ng, opts)];
  for (let q = 0; q < 12; q++) { const a = rnd(W * H), b = rnd(W * H); for (const fd of finders) { const p = fd.find(a, b); s += ";" + p.length; } }
  let links = 0; ng.forEachLinkedNode(W + 1, () => { links++; }, false); s += ":" + ng.getNodesCount() + ":" + ng.getLinksCount() + ":" + links;
  acc += s.length; h = hash(h, s);
}
function asUndirected(g: any): any { const u = new graphlib.Graph({ directed: false }); for (const v of g.nodes()) u.setNode(v); for (const e of g.edges()) u.setEdge(e.v, e.w); return u; }
console.log("acc", acc, "hash", h);
