// delaunator + earcut + rbush: computational geometry on generated point sets: Delaunay triangulations (with hull and
// half-edge checks), polygon triangulation with holes, and an R-tree spatial index (bulk load, insert, remove, search).
import Delaunator from "delaunator";
import earcut, { deviation, flatten } from "earcut";
import RBush from "rbush";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 55, tris = 0, hull = 0, area = 0, found = 0;
for (let round = 0; round < 25; round++) {
  const n = 8000; const coords = new Float64Array(n * 2);
  for (let i = 0; i < n * 2; i++) coords[i] = rnd(1000000) / 100 + (round % 2 == 0 ? 0 : (i % 2) * rnd(1000));
  const d = new Delaunator(coords);
  tris += d.triangles.length / 3; hull += d.hull.length;
  let bad = 0; for (let e = 0; e < d.halfedges.length; e += 7) { const o = d.halfedges[e]; if (o >= 0 && d.halfedges[o] !== e) bad++; }
  for (let t = 0; t < d.triangles.length; t += 3) { const a = d.triangles[t] * 2, b = d.triangles[t + 1] * 2, c = d.triangles[t + 2] * 2; area += Math.abs((coords[b] - coords[a]) * (coords[c + 1] - coords[a + 1]) - (coords[c] - coords[a]) * (coords[b + 1] - coords[a + 1])) / 2; }
  h = hash(h, d.triangles.length + ":" + d.hull.length + ":" + bad + ":" + d.triangles[99] + ":" + d.hull[3]);
  for (let p = 0; p < 60; p++) {
    const m = 20 + rnd(200); const ring: number[][] = [], hole: number[][] = [];
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, r = 100 + rnd(80); ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let i = 0; i < 12; i++) { const a = -(i / 12) * Math.PI * 2, r = 20 + rnd(20); hole.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const flat = flatten(p % 2 == 0 ? [ring, hole] : [ring]);
    const idx = earcut(flat.vertices, flat.holes, flat.dimensions);
    tris += idx.length / 3; h = hash(h, idx.length + ":" + Math.round(deviation(flat.vertices, flat.holes, flat.dimensions, idx) * 1e6) + ":" + idx[5]);
  }
  const tree = new RBush<{ minX: number; minY: number; maxX: number; maxY: number; id: number }>(9);
  const items: any[] = []; for (let i = 0; i < 6000; i++) { const x = rnd(100000) / 10, y = rnd(100000) / 10; items.push({ minX: x, minY: y, maxX: x + rnd(100), maxY: y + rnd(100), id: i }); }
  tree.load(items.slice(0, 4000)); for (let i = 4000; i < 6000; i++) tree.insert(items[i]);
  for (let i = 0; i < 6000; i += 5) tree.remove(items[i]);
  for (let s = 0; s < 800; s++) { const x = rnd(9000), y = rnd(9000); const r = tree.search({ minX: x, minY: y, maxX: x + 500, maxY: y + 500 }); found += r.length; if (tree.collides({ minX: x, minY: y, maxX: x + 5, maxY: y + 5 })) found++; if (s % 100 == 0) h = hash(h, r.map((it) => it.id).sort((a, b) => a - b).slice(0, 8).join()); }
  h = hash(h, tree.all().length + ":" + JSON.stringify(tree.toJSON()).length);
}
console.log("tris", tris, "hull", hull, "area", Math.round(area), "found", found, "hash", h);
