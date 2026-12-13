// ngeohash + latlon-geohash + mgrs + utm + geographiclib-geodesic + wellknown: geohash encoding, neighbours and bounding
// boxes, MGRS and UTM conversions, geodesic inverse / direct problems and polygon areas on the WGS84 ellipsoid, and
// WKT parsing / writing, over generated coordinates.
import ngeohashNs from "ngeohash";
import GeohashNs from "latlon-geohash";
import * as mgrsNs from "mgrs";
import utmNs from "utm";
import geodesicNs from "geographiclib-geodesic";
import wellknownNs from "wellknown";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ngeohash: any = (ngeohashNs as any).encode ? ngeohashNs : (ngeohashNs as any).default, Geohash: any = (GeohashNs as any).default ?? GeohashNs, mgrs: any = (mgrsNs as any).forward ? mgrsNs : (mgrsNs as any).default, utm: any = (utmNs as any).fromLatLon ? utmNs : (utmNs as any).default, geo: any = (geodesicNs as any).Geodesic ?? (geodesicNs as any).default.Geodesic, PolygonArea: any = (geodesicNs as any).PolygonArea ?? (geodesicNs as any).default.PolygonArea, wk: any = (wellknownNs as any).parse ? wellknownNs : (wellknownNs as any).default;
const f = (x: number) => (Math.round(x * 1e6) / 1e6).toString(), W = geo.WGS84;
let h = 257, acc = 0;
for (let i = 0; i < 8000; i++) {
  const lat = rnd(1500000) / 10000 - 75, lon = rnd(3500000) / 10000 - 175, lat2 = rnd(1500000) / 10000 - 75, lon2 = rnd(3500000) / 10000 - 175, p = 4 + i % 6;
  const gh = ngeohash.encode(lat, lon, p), d = ngeohash.decode(gh), bb = ngeohash.decode_bbox(gh), nb = ngeohash.neighbors(gh), gi = ngeohash.encode_int(lat, lon, 40), g2 = Geohash.encode(lat, lon, p), b2 = Geohash.bounds(g2), n2 = Geohash.neighbours(g2);
  let s = gh + ":" + f(d.latitude) + ":" + f(d.error.longitude) + ":" + bb.map(f).join(",") + ":" + nb.join("") + ":" + gi + ":" + f(ngeohash.decode_int(gi, 40).longitude) + ":" + (g2 === gh) + ":" + f(b2.sw.lat) + ":" + n2.ne + n2.s + ":" + f(Geohash.decode(g2).lon) + ":" + (i % 50 == 0 ? ngeohash.bboxes(lat, lon, lat + 0.3, lon + 0.3, 4).length : 0);
  const m = mgrs.forward([lon, lat], 1 + i % 5), back = mgrs.toPoint(m), u = utm.fromLatLon(lat, lon), ll = utm.toLatLon(u.easting, u.northing, u.zoneNum, u.zoneLetter); s += "|" + m + ":" + f(back[0]) + ":" + f(back[1]) + ":" + mgrs.inverse(m).map(f).join(",") + ":" + u.zoneNum + u.zoneLetter + ":" + f(u.easting) + ":" + f(u.northing) + ":" + f(ll.latitude) + ":" + f(ll.longitude);
  const inv = W.Inverse(lat, lon, lat2, lon2), dir = W.Direct(lat, lon, inv.azi1, inv.s12 / 3), line = W.InverseLine(lat, lon, lat2, lon2), mid = line.Position(inv.s12 / 2); s += "|" + f(inv.s12) + ":" + f(inv.azi1) + ":" + f(inv.azi2) + ":" + f(dir.lat2) + ":" + f(dir.lon2) + ":" + f(mid.lat2) + ":" + f(mid.lon2) + ":" + f(inv.a12);
  if (i % 8 == 0) { const pa = new PolygonArea.PolygonArea(W, false), ring: number[][] = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, y = lat / 2 + Math.sin(a) * (2 + k % 3), x = lon / 2 + Math.cos(a) * 3; pa.AddPoint(y, x); ring.push([+x.toFixed(5), +y.toFixed(5)]); } ring.push(ring[0]); const r = pa.Compute(false, true), wkt = wk.stringify({ type: "Polygon", coordinates: [ring] }), gj = wk.parse(wkt), g3 = wk.parse("GEOMETRYCOLLECTION (POINT (" + f(lon) + " " + f(lat) + "), LINESTRING Z (1 2 3, 4 5 " + i + "), MULTIPOLYGON (((0 0, 1 0, 1 1, 0 0)), ((5 5, 6 5, 6 6, 5 5))))"), srid = wk.parse("SRID=4326;POINT(" + f(lon2) + " " + f(lat2) + ")"); s += "|" + f(r.area) + ":" + f(r.perimeter) + ":" + r.number + ":" + wkt.length + ":" + gj.coordinates[0].length + ":" + g3.geometries.length + ":" + wk.stringify(g3).length + ":" + JSON.stringify(srid).length; }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
