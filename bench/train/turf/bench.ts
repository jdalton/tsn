// @turf/* + geolib: geodesic measures over generated features: areas, lengths, distances, bearings, destinations, centroids,
// bounding boxes, point-in-polygon, line simplification, and geolib's distance / bounds / conversion helpers.
import { point, polygon, lineString, featureCollection } from "@turf/helpers";
import { area } from "@turf/area";
import { distance } from "@turf/distance";
import { bbox } from "@turf/bbox";
import { centroid } from "@turf/centroid";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { along } from "@turf/along";
import { length } from "@turf/length";
import { bearing } from "@turf/bearing";
import { destination } from "@turf/destination";
import { simplify } from "@turf/simplify";
import * as geolibNs from "geolib";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const geolib: any = (geolibNs as any).default ?? geolibNs;
const lon = () => rnd(36000) / 100 - 180, lat = () => rnd(16000) / 100 - 80, f = (x: number) => x.toFixed(5);
let h = 188, inside = 0, acc = 0;
for (let i = 0; i < 10000; i++) {
  const c: [number, number] = [lon() / 2, lat()], n = 5 + rnd(8), ring: number[][] = []; for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI, r = 1 + rnd(300) / 100; ring.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a) * 0.6]); } ring.push(ring[0]);
  const poly = polygon([ring], { name: word() }), p1 = point([c[0] + rnd(600) / 100 - 3, c[1] + rnd(400) / 100 - 2]), p2 = point([lon(), lat()]), line = lineString(ring.slice(0, n).map((p, k) => [p[0] + (k % 2) * 0.01, p[1] - (k % 3) * 0.02]));
  const isIn = booleanPointInPolygon(p1, poly); if (isIn) inside++;
  const d = distance(p1, p2, { units: i % 2 ? "kilometers" : "miles" }), br = bearing(p1, p2), dest = destination(p1, 50 + rnd(500), br, { units: "kilometers" }), len = length(line, { units: "kilometers" }), mid = along(line, len / 3, { units: "kilometers" }), cen = centroid(poly), bb = bbox(featureCollection([poly, p1, line] as any)), simp = simplify(line, { tolerance: 0.3 + (i % 5) / 10, highQuality: i % 2 == 0 });
  h = hash(h, f(area(poly) / 1e6) + f(d) + f(br) + dest.geometry.coordinates.map(f).join() + f(len) + mid.geometry.coordinates.map(f).join() + cen.geometry.coordinates.map(f).join() + bb.map(f).join() + ":" + simp.geometry.coordinates.length);
  const g1 = { latitude: p1.geometry.coordinates[1], longitude: p1.geometry.coordinates[0] }, g2 = { lat: p2.geometry.coordinates[1], lng: p2.geometry.coordinates[0] }, pts = ring.map(p => ({ latitude: p[1], longitude: p[0] }));
  acc += geolib.getDistance(g1, g2) % 1000 + geolib.getPreciseDistance(g1, g2, 10) % 1000 + (geolib.isPointInPolygon(g1, pts) === isIn ? 1 : 0) + (geolib.isPointWithinRadius(g1, pts[0], 300000) ? 1 : 0);
  if (i % 4 == 0) { const b = geolib.getBounds(pts), ctr = geolib.getCenter(pts), near = geolib.findNearest(g1, pts), ord = geolib.orderByDistance(g1, pts); h = hash(h, f(b.maxLat) + f(b.minLng) + f(ctr.latitude) + f(near.longitude) + f(ord[n - 1].latitude) + geolib.getCompassDirection(g1, g2) + f(geolib.getRhumbLineBearing(g1, g2)) + geolib.getPathLength(pts) + ":" + geolib.getAreaOfPolygon(pts).toFixed(0) + geolib.decimalToSexagesimal(g1.latitude) + f(geolib.sexagesimalToDecimal("51° 31' 10.11\" N")) + f(geolib.convertDistance(12345, "mi")) + f(geolib.computeDestinationPoint(g1, 15000, 180).latitude)); }
}
console.log("inside", inside, "acc", acc, "hash", h);
