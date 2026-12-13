// @dagrejs/graphlib + graphology: build generated directed / undirected graphs and run algorithms over them: Dijkstra,
// topological sort, Tarjan components, cycles, pre / post order, Prim; node / edge iteration, attributes, neighbours, degrees.
import * as graphlib from "@dagrejs/graphlib";
import GraphologyPkg from "graphology";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const { Graph, alg } = graphlib as any;
const Graphology: any = (GraphologyPkg as any).default ?? GraphologyPkg;
let h = 120, acc = 0;
for (let round = 0; round < 25; round++) {
  const N = 300 + rnd(300), g = new Graph({ directed: true, compound: round % 4 == 0 }), u = new Graph({ directed: false });
  for (let i = 0; i < N; i++) { g.setNode("n" + i, { w: rnd(100), label: word() }); u.setNode("n" + i); }
  for (let i = 0; i < N * 3; i++) { const a = rnd(N), b = rnd(N); if (a == b) continue; if (round % 2 == 0 && a > b) g.setEdge("n" + b, "n" + a, { w: 1 + rnd(20) }); else g.setEdge("n" + a, "n" + b, { w: 1 + rnd(20) }); u.setEdge("n" + a, "n" + b, 1 + rnd(20)); }
  for (let i = 1; i < N; i++) u.setEdge("n" + (i - 1), "n" + i, 30);
  const dj = alg.dijkstra(g, "n0", (e: any) => g.edge(e).w); let reach = 0, far = 0; for (const k of Object.keys(dj)) if (dj[k].distance < Infinity) { reach++; far = Math.max(far, dj[k].distance); }
  const comps = alg.tarjan(g), cc = alg.components(u), acyclic = alg.isAcyclic(g);
  let topo = ""; if (acyclic) { const t = alg.topsort(g); topo = t.slice(0, 5).join(","); acc += t.length; } else acc += alg.findCycles(g).length;
  const pre = alg.preorder(g, ["n0"]), post = alg.postorder(g, ["n0"]), mst = alg.prim(u, (e: any) => u.edge(e));
  if (round % 4 == 0) { g.setParent("n1", "n0"); g.setParent("n2", "n0"); acc += g.children("n0").length; }
  g.removeNode("n" + rnd(N)); const f = g.filterNodes((v: string) => g.node(v).w > 50);
  h = hash(h, reach + ":" + far + ":" + comps.length + ":" + cc.length + ":" + topo + ":" + pre.length + ":" + post[0] + ":" + mst.edgeCount() + ":" + g.nodeCount() + "/" + g.edgeCount() + ":" + f.nodeCount() + ":" + g.sources().length + ":" + g.sinks().length + ":" + (g.successors("n5") ?? []).length + ":" + (g.inEdges("n7") ?? []).length + ":" + JSON.stringify(graphlib.json.write(f)).length);
  const G = new Graphology({ type: round % 2 ? "directed" : "mixed", multi: round % 3 == 0 });
  for (let i = 0; i < N; i++) G.addNode("v" + i, { w: rnd(100), kind: words[i % 5] });
  for (let i = 0; i < N * 4; i++) { const a = "v" + rnd(N), b = "v" + rnd(N); if (a == b) continue; if (G.multi || !G.hasDirectedEdge(a, b)) G.addDirectedEdge(a, b, { w: rnd(9) }); if (G.type == "mixed" && i % 7 == 0 && !G.hasUndirectedEdge(a, b)) G.addUndirectedEdge(a, b); }
  let deg = 0, heavy = 0, nb = 0; G.forEachNode((n: string, at: any) => { deg += G.degree(n) * (at.w & 1); if (G.outDegree(n) > 5) heavy++; }); G.forEachEdge((_e: string, at: any, s: string, t: string, sa: any, ta: any) => { if (at.w !== undefined && sa.kind === ta.kind) nb++; });
  G.updateEachNodeAttributes((_n: string, at: any) => ({ ...at, w: at.w + 1 })); G.dropNode("v" + rnd(N)); const sub = G.filterNodes((_n: string, at: any) => at.kind === "alpha");
  const seen = new Set<string>(["v0"]), queue = ["v0"]; while (queue.length) { const x = queue.pop()!; G.forEachOutNeighbor(x, (y: string) => { if (!seen.has(y)) { seen.add(y); queue.push(y); } }); }
  const copy = G.copy(); copy.clearEdges(); acc += copy.order + G.neighbors("v1").length + G.inNeighbors("v2").length + G.reduceNodes((a: number, _n: string, at: any) => a + at.w, 0);
  h = hash(h, G.order + "/" + G.size + ":" + deg + ":" + heavy + ":" + nb + ":" + sub.length + ":" + seen.size + ":" + G.directedSize + ":" + G.undirectedSize + ":" + G.export().edges.length + ":" + G.someEdge((_e: string, at: any) => at.w == 8) + G.findNode((_n: string, at: any) => at.w > 98));
}
console.log("acc", acc, "hash", h);
