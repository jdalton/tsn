// FAILS on v2: run: "out of memory" (now: an array element past a hole of more than 134 million elements): `styfn.parse` caches in `propCache = []` indexed by a 32-bit hash; V8 keeps that array sparse (a dictionary), v2 has dense arrays only.
// cytoscape (headless): graph model and algorithms over a generated graph: BFS / DFS, Dijkstra, A*, Kruskal, PageRank, centralities, components, selectors, layouts (grid, circle, breadthfirst), batch edits.
import cytoscape from "cytoscape";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const N = 400, els: any[] = [];
for (let i = 0; i < N; i++) els.push({ group: "nodes", data: { id: "n" + i, w: rnd(10), kind: ["a", "b", "c"][i % 3] } });
for (let i = 0; i < N * 3; i++) { const a = rnd(N), b = rnd(N); if (a != b) els.push({ group: "edges", data: { id: "e" + i, source: "n" + a, target: "n" + b, weight: 1 + rnd(20) } }); }
const cy = cytoscape({ headless: true, styleEnabled: false, elements: els });
let h = 1, acc = 0;
const wf = (e: any) => e.data("weight");
for (let i = 0; i < 12; i++) {
  const root = cy.getElementById("n" + rnd(N)), tgt = cy.getElementById("n" + rnd(N));
  const dj = cy.elements().dijkstra({ root, weight: wf, directed: false }); const p = dj.pathTo(tgt); acc += p.length; h = hash(h, dj.distanceTo(tgt) + "|" + p.map((x: any) => x.id()).join(","));
  const as = cy.elements().aStar({ root, goal: tgt, weight: wf, directed: false }); h = hash(h, String(as.found) + as.distance + as.path.map((x: any) => x.id()).join(","));
  const order: string[] = []; cy.elements().bfs({ roots: root, visit: (v: any) => { order.push(v.id()); }, directed: false }); acc += order.length; h = hash(h, order.slice(0, 30).join(","));
  const d: string[] = []; cy.elements().dfs({ roots: root, visit: (v: any) => { d.push(v.id()); }, directed: false }); h = hash(h, d.slice(0, 30).join(","));
}
const mst = cy.elements().kruskal(wf); acc += mst.length; h = hash(h, mst.map((x: any) => x.id()).join(","));
const pr = cy.elements().pageRank({}); const bc = cy.elements().betweennessCentrality({ weight: wf, directed: false }); const cc = cy.elements().closenessCentralityNormalized({ weight: wf });
let s = 0; cy.nodes().forEach((n: any) => { s += pr.rank(n) + bc.betweenness(n) + cc.closeness(n); h = hash(h, n.degree(false) + ""); }); 
const comps = cy.elements().components(); acc += comps.length;
cy.nodes("[kind = \"a\"][w > 4]").forEach((n: any) => { acc += n.neighborhood().length + n.connectedEdges().length; });
cy.layout({ name: "grid", animate: false } as any).run(); cy.layout({ name: "circle", animate: false } as any).run(); cy.layout({ name: "breadthfirst", animate: false, directed: true } as any).run();
cy.nodes().forEach((n: any) => { const p = n.position(); h = hash(h, Math.round(p.x) + "," + Math.round(p.y)); });
cy.batch(() => { for (let i = 0; i < 60; i++) cy.remove(cy.getElementById("e" + rnd(N * 3))); for (let i = 0; i < 40; i++) cy.add({ group: "edges", data: { id: "x" + i, source: "n" + rnd(N), target: "n" + rnd(N), weight: 3 } }); });
console.log("acc", acc, "hash", h, "score", s.toFixed(6), cy.nodes().length, cy.edges().length);
