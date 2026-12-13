// @dagrejs/dagre: layered layout of generated directed graphs (ranking, ordering with crossing reduction, coordinate
// assignment, edge points and labels) with several rank directions, rankers and compound clusters.
import * as dagreNs from "@dagrejs/dagre";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const dagre: any = (dagreNs as any).default ?? dagreNs;
const dirs = ["TB", "LR", "BT", "RL"], rankers = ["network-simplex", "tight-tree", "longest-path"];
let h = 145, acc = 0;
for (let round = 0; round < 16; round++) {
  const g = new dagre.graphlib.Graph({ multigraph: round % 5 == 0, compound: round % 3 == 0 });
  g.setGraph({ rankdir: dirs[round % 4], ranker: rankers[round % 3], nodesep: 20 + rnd(40), ranksep: 30 + rnd(40), edgesep: 10, marginx: 8, marginy: 8, align: round % 4 == 1 ? "UL" : undefined, acyclicer: round % 2 ? "greedy" : undefined });
  g.setDefaultEdgeLabel(() => ({})); const n = 30 + rnd(50);
  for (let i = 0; i < n; i++) g.setNode("n" + i, { label: word(), width: 30 + rnd(90), height: 20 + rnd(30) });
  for (let i = 1; i < n; i++) { g.setEdge("n" + rnd(i), "n" + i, { weight: 1 + rnd(3), minlen: 1 + (rnd(8) == 0 ? 1 : 0), ...(rnd(4) == 0 ? { label: word(), width: 40, height: 14, labelpos: "c" } : {}) }); if (rnd(3) == 0) g.setEdge("n" + rnd(n), "n" + rnd(n), {}, round % 5 == 0 ? "e" + i : undefined); }
  if (round % 3 == 0) { for (let c = 0; c < 4; c++) g.setNode("c" + c, { label: "cluster" }); for (let i = 0; i < n; i++) if (i % 6 < 4 && rnd(2)) g.setParent("n" + i, "c" + (i % 4)); }
  dagre.layout(g);
  let s = g.graph().width.toFixed(1) + "x" + g.graph().height.toFixed(1); const ranks = new Set<number>();
  for (const v of g.nodes().slice(0, 12)) { const nd = g.node(v); s += "|" + nd.x.toFixed(1) + "," + nd.y.toFixed(1); } for (const v of g.nodes()) ranks.add(Math.round(dirs[round % 4] == "TB" || dirs[round % 4] == "BT" ? g.node(v).y : g.node(v).x));
  let pts = 0; for (const e of g.edges()) { const ed = g.edge(e); pts += ed.points.length; if (ed.x !== undefined) acc += Math.round(ed.x); } acc += pts + ranks.size;
  h = hash(h, s + ":" + pts + ":" + ranks.size);
}
console.log("acc", acc, "hash", h);
