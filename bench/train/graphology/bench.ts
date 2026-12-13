// graphology (+ shortest-path, metrics, traversal, components): a multi-purpose graph object — build generated
// directed / undirected graphs with attributes, mutate them, iterate neighbours and edges, and run Dijkstra,
// unweighted shortest paths, centralities, density, BFS / DFS and component searches.
import GraphNs from "graphology";
import * as sp from "graphology-shortest-path";
import degreeCentralityNs from "graphology-metrics/centrality/degree.js";
import pagerankNs from "graphology-metrics/centrality/pagerank.js";
import * as densityNs from "graphology-metrics/graph/density.js";
import { bfsFromNode, dfsFromNode } from "graphology-traversal";
import { connectedComponents, stronglyConnectedComponents } from "graphology-components";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Graph: any = (GraphNs as any).default ?? GraphNs, dij: any = (sp as any).dijkstra ?? (sp as any).default.dijkstra, uw: any = (sp as any).unweighted ?? (sp as any).default.unweighted, degC: any = (degreeCentralityNs as any).degreeCentrality ?? (degreeCentralityNs as any).default?.degreeCentrality ?? degreeCentralityNs, pagerank: any = (pagerankNs as any).default ?? pagerankNs, density: any = (densityNs as any).density ?? (densityNs as any).default?.density ?? (densityNs as any).default;
const f = (x: number) => (Math.round(x * 1e6) / 1e6).toString();
let h = 273, acc = 0;
for (let round = 0; round < 180; round++) {
  const n = 150 + rnd(150), g = new Graph({ type: round % 2 ? "directed" : "undirected", multi: false, allowSelfLoops: false });
  for (let i = 0; i < n; i++) g.addNode("n" + i, { label: word(), w: rnd(100) });
  for (let i = 1; i < n; i++) { g.mergeEdge("n" + rnd(i), "n" + i, { weight: 1 + rnd(9) }); if (rnd(2)) { const a = "n" + rnd(n), b = "n" + rnd(n); if (a != b) g.mergeEdge(a, b, { weight: 1 + rnd(9) }); } }
  for (let k = 0; k < 20; k++) { const v = "n" + (n - 1 - k * 2); if (k % 4 == 0 && g.hasNode(v)) g.dropNode(v); else if (g.hasNode(v)) g.updateNodeAttribute(v, "w", (x: number) => x + 1); }
  let s = g.order + ":" + g.size + ":" + g.degree("n0") + ":" + g.neighbors("n1").length + ":" + g.reduceEdges((a: number, _e: string, at: any) => a + at.weight, 0) + ":" + g.filterNodes((_v: string, at: any) => at.w > 50).length + ":" + g.findNode((_v: string, at: any) => at.label == "mu") + ":" + g.mapNodes((v: string) => g.degree(v)).reduce((a: number, b: number) => Math.max(a, b), 0);
  const p = dij.bidirectional(g, "n0", "n" + (n >> 1), "weight"), sl = dij.singleSource(g, "n0", "weight"), up = uw.bidirectional(g, "n0", "n" + (n >> 2)), lens = uw.singleSourceLength(g, "n3"); s += "|" + (p ? p.length + p.slice(-2).join("") : "none") + ":" + Object.keys(sl).length + ":" + (up ? up.length : "none") + ":" + Object.values(lens).reduce((a: any, b: any) => a + b, 0);
  const dc = degC(g), pr = pagerank(g, { maxIterations: 60, tolerance: 1e-6, getEdgeWeight: null }), top = Object.keys(pr).sort((a, b) => pr[b] - pr[a] || (a < b ? -1 : 1)).slice(0, 3); s += "|" + f(dc.n0) + ":" + top.join(",") + ":" + f(pr[top[0]]) + ":" + f(density(g));
  let bfs = 0, dfs = ""; bfsFromNode(g, "n0", (_v: string, _a: any, depth: number) => { bfs += depth; }); dfsFromNode(g, "n0", (v: string, _a: any, depth: number) => { if (depth == 3 && dfs.length < 40) dfs += v; }); const cc = connectedComponents(g), scc = g.type == "directed" ? stronglyConnectedComponents(g).length : 0; s += "|" + bfs + ":" + dfs + ":" + cc.length + ":" + cc[0].length + ":" + scc;
  const copy = g.copy(), ser = g.export(); copy.clearEdges(); const back = Graph.from(ser); s += "|" + copy.size + ":" + ser.edges.length + ":" + back.size + ":" + JSON.stringify(ser.nodes[5]).length + ":" + g.inspect().order;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
