// supercluster + geojson-vt + proj4: cluster generated points per zoom level and query clusters / leaves / expansion zooms,
// slice generated GeoJSON into vector tiles, and project coordinates between WGS84, Web Mercator, UTM and a Lambert conic.
import Supercluster from "supercluster";
import GeoJSONVT from "geojson-vt";
import proj4 from "proj4";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const pts: any[] = []; for (let i = 0; i < 60000; i++) { const cx = [-74, 2.3, 139.7, 13.4, -46.6][i % 5], cy = [40.7, 48.8, 35.7, 52.5, -23.5][i % 5]; pts.push({ type: "Feature", properties: { id: i, w: rnd(100), kind: words[rnd(4)] }, geometry: { type: "Point", coordinates: [cx + (rnd(20000) - 10000) / 1000 * (rnd(4) == 0 ? 4 : 1), cy + (rnd(16000) - 8000) / 1000] } }); }
const idx = new Supercluster({ radius: 60, maxZoom: 14, minPoints: 3, map: (p: any) => ({ sum: p.w, n: 1 }), reduce: (a: any, p: any) => { a.sum += p.sum; a.n += p.n; } }).load(pts);
let h = 144, acc = 0;
for (let i = 0; i < 2500; i++) {
  const z = rnd(15), c = i % 5, cx = [-74, 2.3, 139.7, 13.4, -46.6][c], cy = [40.7, 48.8, 35.7, 52.5, -23.5][c], span = 40 / (1 << Math.min(z, 6));
  const cl = idx.getClusters([cx - span, cy - span / 2, cx + span, cy + span / 2], z); acc += cl.length; let s = "";
  for (let k = 0; k < cl.length && k < 4; k++) { const f: any = cl[k]; if (f.properties.cluster) { s += f.properties.point_count + ":" + f.properties.sum + ":" + idx.getClusterExpansionZoom(f.id) + ":" + idx.getChildren(f.id).length + ":" + idx.getLeaves(f.id, 5, 2).length + ";"; } else s += "p" + f.properties.id + ";"; }
  if (i % 10 == 0) { const t = idx.getTile(Math.min(z, 10), (1 << Math.min(z, 10)) * ((cx + 180) / 360) | 0, (1 << Math.min(z, 10)) * 0.4 | 0); s += t ? t.features.length : "-"; }
  h = hash(h, s);
}
const feats: any[] = []; for (let i = 0; i < 1500; i++) { const x = rnd(3400) / 10 - 170, y = rnd(1500) / 10 - 75, n = 4 + rnd(40), ring: number[][] = []; for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2, r = 1 + rnd(300) / 100; ring.push([x + Math.cos(t) * r, y + Math.sin(t) * r * 0.6]); } ring.push(ring[0]);
  feats.push(i % 3 == 0 ? { type: "Feature", properties: { i }, geometry: { type: "LineString", coordinates: ring.slice(0, n) } } : { type: "Feature", properties: { i, name: word() }, geometry: { type: i % 7 == 0 ? "MultiPolygon" : "Polygon", coordinates: i % 7 == 0 ? [[ring]] : [ring] } }); }
const vt = new GeoJSONVT({ type: "FeatureCollection", features: feats } as any, { maxZoom: 10, tolerance: 3, extent: 4096, buffer: 64, indexMaxZoom: 4, indexMaxPoints: 500 });
for (let i = 0; i < 1500; i++) { const z = rnd(9), n = 1 << z, t = vt.getTile(z, rnd(n), rnd(n)); if (t) { acc += t.features.length; let g = 0; for (const f of t.features) g += f.geometry.length + (f.type as number); h = hash(h, t.numPoints + ":" + t.numSimplified + ":" + g); } }
proj4.defs("EPSG:32633", "+proj=utm +zone=33 +datum=WGS84 +units=m +no_defs"); proj4.defs("EPSG:2154", "+proj=lcc +lat_1=49 +lat_2=44 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs"); proj4.defs("EPSG:27700", "+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs");
const toUtm = proj4("EPSG:4326", "EPSG:32633"), toMerc = proj4("EPSG:4326", "EPSG:3857"), toLcc = proj4("EPSG:4326", "EPSG:2154"), toBng = proj4("EPSG:4326", "EPSG:27700");
for (let i = 0; i < 30000; i++) { const p = [rnd(40000) / 1000 - 8, 36 + rnd(30000) / 1000], a = toUtm.forward(p), b = toMerc.forward(p), c = toLcc.forward(p), d = toBng.forward(p), back = toUtm.inverse(a), back2 = toBng.inverse(d); if (Math.abs(back[0] - p[0]) < 1e-6 && Math.abs(back2[1] - p[1]) < 1e-5) acc++; if (i % 50 == 0) h = hash(h, a[0].toFixed(2) + "," + a[1].toFixed(2) + "," + b[0].toFixed(2) + "," + c[1].toFixed(2) + "," + d[0].toFixed(2)); }
console.log("acc", acc, "hash", h);
