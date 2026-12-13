// kdbush + flatbush + d3-quadtree + polygon-clipping: index generated points and boxes, run range / radius / nearest-neighbour
// queries, and clip generated polygons (union, intersection, difference, xor), comparing areas. (d3-polygon's hull was part
// of this and is its own workload: bench/train/d3-polygon.)
import KDBush from "kdbush";
import Flatbush from "flatbush";
import { quadtree } from "d3-quadtree";
import polygonClipping from "polygon-clipping";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const N = 40000; const xs = new Float64Array(N), ys = new Float64Array(N);
const kd = new KDBush(N, 32), fb = new Flatbush(N, 12);
const pts: [number, number][] = [];
for (let i = 0; i < N; i++) { xs[i] = rnd(100000) / 100; ys[i] = rnd(100000) / 100; kd.add(xs[i], ys[i]); fb.add(xs[i], ys[i], xs[i] + rnd(500) / 100, ys[i] + rnd(500) / 100); if (i < 8000) pts.push([xs[i], ys[i]]); }
kd.finish(); fb.finish();
const qt = quadtree<[number, number]>().addAll(pts);
let h = 105, found = 0, acc = 0;
for (let i = 0; i < 4000; i++) {
  const x = rnd(1000), y = rnd(1000), w = 5 + rnd(40), r = 3 + rnd(25);
  const a = kd.range(x, y, x + w, y + w), b = kd.within(x, y, r), c = fb.search(x, y, x + w, y + w), d = fb.neighbors(x, y, 5, 50);
  found += a.length + b.length + c.length + d.length; a.sort((p, q) => p - q); c.sort((p, q) => p - q);
  h = hash(h, a.slice(0, 5).join(",") + "|" + b.length + "|" + c.slice(0, 5).join(",") + "|" + d.join(","));
  const near = qt.find(x, y, 30); if (near) acc += Math.round(near[0] + near[1]);
  if (i % 8 == 0) { let cnt = 0; qt.visit((node: any, x0: number, y0: number, x1: number, y1: number) => { if (!node.length) { do { const p = node.data; if (p[0] >= x && p[0] < x + w && p[1] >= y && p[1] < y + w) cnt++; } while ((node = node.next)); } return x0 >= x + w || y0 >= y + w || x1 < x || y1 < y; }); found += cnt; }
}
function poly(cx: number, cy: number, n: number, rad: number): [number, number][] { const p: [number, number][] = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, rr = rad * (0.5 + rnd(100) / 200); p.push([Math.round((cx + Math.cos(t) * rr) * 100) / 100, Math.round((cy + Math.sin(t) * rr) * 100) / 100]); } p.push(p[0]); return p; }
const polygonArea = (p: number[][]): number => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const area = (mp: any): number => { let s = 0; for (const pg of mp) for (let k = 0; k < pg.length; k++) s += (k == 0 ? 1 : -1) * Math.abs(polygonArea(pg[k])); return s; };
for (let i = 0; i < 500; i++) {
  const A = poly(50, 50, 5 + rnd(20), 40), B = poly(50 + rnd(40), 50 + rnd(40), 5 + rnd(20), 35), C = poly(30 + rnd(40), 70, 4 + rnd(6), 25);
  const u = polygonClipping.union([A], [B], [C]), n = polygonClipping.intersection([A], [B]), df = polygonClipping.difference([A], [B], [C]), x = polygonClipping.xor([A], [B]);
  h = hash(h, u.length + ":" + area(u).toFixed(3) + ":" + n.length + ":" + area(n).toFixed(3) + ":" + df.length + ":" + area(df).toFixed(3) + ":" + area(x).toFixed(3));
  acc += u.length + n.length + df.length + x.length;
}
console.log("found", found, "acc", acc, "hash", h);
