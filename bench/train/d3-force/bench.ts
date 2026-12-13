// d3-force: force simulations stepped by hand (no timer): many-body with the quadtree approximation, links, collisions,
// centering, x / y positioning and radial forces over generated graphs, with a seeded random source.
import { forceSimulation, forceManyBody, forceLink, forceCollide, forceCenter, forceX, forceY, forceRadial } from "d3-force";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 143, acc = 0;
for (let round = 0; round < 6; round++) {
  const n = 150 + rnd(200), nodes: any[] = [], links: any[] = [];
  for (let i = 0; i < n; i++) nodes.push({ id: "n" + i, r: 2 + rnd(8), group: i % 5 });
  for (let i = 1; i < n; i++) { links.push({ source: "n" + i, target: "n" + rnd(i), w: 1 + rnd(4) }); if (rnd(4) == 0) links.push({ source: "n" + i, target: "n" + rnd(n), w: 1 }); }
  let s = round * 7 + 1; const rs = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const sim = forceSimulation(nodes).randomSource(rs).stop().alphaDecay(0.03).velocityDecay(0.35)
    .force("charge", forceManyBody().strength(-30 - round).theta(0.8).distanceMax(400))
    .force("link", forceLink(links).id((d: any) => d.id).distance((l: any) => 20 + l.w * 6).strength(0.4).iterations(2))
    .force("collide", forceCollide().radius((d: any) => d.r + 1).iterations(2))
    .force(round % 3 == 0 ? "radial" : "center", round % 3 == 0 ? forceRadial((d: any) => 40 + d.group * 30, 0, 0).strength(0.2) : forceCenter(0, 0))
    .force("x", forceX().strength(0.03)).force("y", forceY((d: any) => d.group * 10).strength(0.03));
  if (round % 4 == 0) { nodes[0].fx = 0; nodes[0].fy = 0; }
  for (let t = 0; t < 120; t++) { sim.tick(); if (t % 40 == 39) { let cx = 0, cy = 0; for (const nd of nodes) { cx += nd.x; cy += nd.y; } h = hash(h, cx.toFixed(3) + "," + cy.toFixed(3) + "," + sim.alpha().toFixed(5)); } }
  const near = sim.find(10, 10, 50); acc += near ? near.index : -1; let ov = 0; for (let i = 0; i < 60; i++) for (let j = i + 1; j < 60; j++) { const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y; if (Math.sqrt(dx * dx + dy * dy) < nodes[i].r + nodes[j].r) ov++; } acc += ov;
  h = hash(h, nodes.slice(0, 6).map(d => d.x.toFixed(2) + ":" + d.vy.toFixed(4)).join(",") + (links[0].source.id ?? "") + links[5].index);
}
console.log("acc", acc, "hash", h);
