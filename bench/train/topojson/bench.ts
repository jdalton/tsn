// topojson-server + topojson-client: build topologies from generated GeoJSON grids of polygons that share borders, quantize
// them, and read them back as features, meshes, merged regions and neighbour lists.
import { topology } from "topojson-server";
import { feature, mesh, merge, neighbors, quantize, bbox, transform, meshArcs, untransform } from "topojson-client";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 197, arcs = 0, acc = 0;
for (let round = 0; round < 70; round++) {
  const W = 14 + round % 5, H = 12, jx: number[][] = [], jy: number[][] = [];
  for (let y = 0; y <= H; y++) { jx.push([]); jy.push([]); for (let x = 0; x <= W; x++) { jx[y].push(x * 10 + (x > 0 && x < W ? rnd(60) / 10 - 3 : 0)); jy[y].push(y * 10 + (y > 0 && y < H ? rnd(60) / 10 - 3 : 0)); } }
  const P = (x: number, y: number) => [jx[y][x], jy[y][x]];
  const cells: any[] = [], pts: any[] = [], lines: any[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ring = [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1), P(x, y)]; cells.push({ type: "Feature", id: y * W + x, properties: { name: word(), group: (x >> 2) + (y >> 2) * 10, v: rnd(100) }, geometry: (x + y) % 11 == 0 ? { type: "MultiPolygon", coordinates: [[ring]] } : { type: "Polygon", coordinates: [ring] } }); if ((x + y) % 5 == 0) pts.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [x * 10 + 5, y * 10 + 5] } }); }
  for (let y = 1; y < H; y += 3) { const l = []; for (let x = 0; x <= W; x++) l.push(P(x, y)); lines.push({ type: "Feature", properties: { y }, geometry: { type: "LineString", coordinates: l } }); }
  const topo: any = topology({ cells: { type: "FeatureCollection", features: cells }, pts: { type: "FeatureCollection", features: pts }, roads: { type: "FeatureCollection", features: lines } } as any, round % 2 ? 1e4 : undefined);
  const q: any = topo.transform ? topo : quantize(topo, 1e5); arcs += q.arcs.length;
  const fc: any = feature(q, q.objects.cells), borders: any = mesh(q, q.objects.cells, (a: any, b: any) => a !== b), outer: any = mesh(q, q.objects.cells, (a: any, b: any) => a === b), groupBorders: any = mesh(q, q.objects.cells, (a: any, b: any) => a !== b && a.properties.group !== b.properties.group);
  const nb = neighbors(q.objects.cells.geometries), region: any = merge(q, q.objects.cells.geometries.filter((g: any) => g.properties.group == 0)), bb = bbox(q), tf = q.transform ? transform(q.transform) : null, utf = q.transform ? untransform(q.transform) : null, ma = meshArcs(q, q.objects.roads);
  let nsum = 0; for (const l of nb) nsum += l.length; let blen = 0; for (const l of borders.coordinates) blen += l.length; acc += nsum + blen;
  h = hash(h, q.arcs.length + ":" + fc.features.length + ":" + fc.features[7].geometry.coordinates[0].map((p: number[]) => p.map(v => v.toFixed(3)).join(",")).join(";").length + ":" + blen + ":" + outer.coordinates.length + ":" + groupBorders.coordinates.length + ":" + nsum + ":" + region.coordinates.length + ":" + region.coordinates[0][0].length + ":" + bb.map((v: number) => v.toFixed(2)).join() + ":" + (tf ? tf([10, 10]).map(v => v.toFixed(3)).join() : "") + ":" + (utf ? utf([15.5, 22.25]).join() : "") + ":" + ma.arcs.length + ":" + JSON.stringify(q).length);
}
console.log("arcs", arcs, "acc", acc, "hash", h);
