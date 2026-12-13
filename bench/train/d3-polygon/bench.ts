// d3-polygon: convex hulls, areas, centroids, perimeters and containment tests over generated point sets. (polygonHull reads
// a `var` that is assigned before its declaration statement: tests/v2/v2_compat_01_var_after_use.ts.)
import { polygonHull, polygonArea, polygonCentroid, polygonContains, polygonLength } from "d3-polygon";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 105, acc = 0;
for (let i = 0; i < 20000; i++) {
  const pts: [number, number][] = []; const n = 3 + rnd(60); for (let k = 0; k < n; k++) pts.push([rnd(10000) / 10, rnd(10000) / 10]);
  const hull = polygonHull(pts)!, cen = polygonCentroid(hull); acc += hull.length + (polygonContains(hull, [500, 500]) ? 1 : 0);
  h = hash(h, cen[0].toFixed(4) + cen[1].toFixed(4) + polygonLength(hull).toFixed(3) + polygonArea(hull).toFixed(2));
}
console.log("acc", acc, "hash", h);
