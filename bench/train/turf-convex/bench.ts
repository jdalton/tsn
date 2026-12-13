// @turf/* (helpers, area, bbox, centroid, distance, bearing, destination, along, length, boolean-point-in-polygon,
// simplify, bezier-spline, convex): planar and great-circle measurements and constructions on generated GeoJSON.
import { point, lineString, polygon, featureCollection } from "@turf/helpers";
import { area } from "@turf/area";
import { bbox } from "@turf/bbox";
import { centroid } from "@turf/centroid";
import { distance } from "@turf/distance";
import { bearing } from "@turf/bearing";
import { destination } from "@turf/destination";
import { along } from "@turf/along";
import { length } from "@turf/length";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { simplify } from "@turf/simplify";
import { bezierSpline } from "@turf/bezier-spline";
import { convex } from "@turf/convex";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: number) => (Math.round(x * 1e5) / 1e5).toString(), c = (): [number, number] => [rnd(34000) / 100 - 170, rnd(15000) / 100 - 75];
let h = 267, acc = 0, inside = 0;
for (let i = 0; i < 7500; i++) {
  const o = c(), n = 8 + rnd(20), ring: [number, number][] = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, r = 1 + rnd(300) / 100; ring.push([o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r * 0.6]); } ring.push(ring[0]);
  const poly = polygon([ring], { id: i }), line = lineString(ring.slice(0, -1).map((p, k) => [p[0] + (k % 3) / 10, p[1] - (k % 2) / 10] as [number, number])), a = point(c()), b = point(c()), units = (["kilometers", "miles", "degrees"] as const)[i % 3];
  const d = distance(a, b, { units }), br = bearing(a, b), dest = destination(a, 100 + rnd(900), br, { units: "kilometers" }), len = length(line, { units: "kilometers" }), mid = along(line, len / 2, { units: "kilometers" }), cen = centroid(poly), bb = bbox(poly), simp = simplify(line, { tolerance: 0.05 + (i % 5) / 20, highQuality: i % 2 == 0 }), sp = bezierSpline(lineString(ring.slice(0, 6)), { resolution: 2000, sharpness: 0.85 }), pts = featureCollection(Array.from({ length: 12 }, () => point([o[0] + (rnd(600) - 300) / 100, o[1] + (rnd(400) - 200) / 100]))), hull = convex(pts);
  let hits = 0; for (const p of pts.features) if (booleanPointInPolygon(p, poly, { ignoreBoundary: i % 2 == 0 })) hits++; inside += hits;
  const s = f(area(poly)) + "|" + f(d) + "|" + f(br) + "|" + dest.geometry.coordinates.map(f).join(",") + "|" + f(len) + "|" + mid.geometry.coordinates.map(f).join(",") + "|" + cen.geometry.coordinates.map(f).join(",") + "|" + bb.map(f).join(",") + "|" + simp.geometry.coordinates.length + "|" + sp.geometry.coordinates.length + ":" + f(sp.geometry.coordinates[sp.geometry.coordinates.length >> 1][0]) + "|" + (hull ? hull.geometry.coordinates[0].length + ":" + f(area(hull)) : "none") + "|" + hits;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "inside", inside, "hash", h);
