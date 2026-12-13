// vt-pbf + pbf + @mapbox/vector-tile (tiles cut by geojson-vt): slice generated GeoJSON (points, lines, polygons) into vector tiles,
// encode the tiles to protobuf, decode them again and turn the features back into GeoJSON.
import geojsonvtNs from "geojson-vt";
import vtpbfNs from "vt-pbf";
import * as PbfNs from "pbf";
import { VectorTile } from "@mapbox/vector-tile";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const geojsonvt: any = (geojsonvtNs as any).default ?? geojsonvtNs, vtpbf: any = (vtpbfNs as any).fromGeojsonVt ? vtpbfNs : (vtpbfNs as any).default, Pbf: any = (PbfNs as any).PbfReader;
const pt = () => [rnd(36000) / 100 - 180, rnd(16000) / 100 - 80];
function feature(i: number): any { const k = i % 3, props = { id: i, name: word(), kind: ["road", "park", "poi"][k], size: rnd(1000) / 10, flag: i % 2 == 0 }; if (k == 2) return { type: "Feature", properties: props, geometry: { type: "Point", coordinates: pt() } }; const c = pt(), n = 6 + rnd(30), ring: number[][] = []; if (k == 0) { let x = c[0], y = c[1]; for (let j = 0; j < n; j++) { x += (rnd(200) - 100) / 50; y += (rnd(200) - 100) / 80; ring.push([Math.max(-179, Math.min(179, x)), Math.max(-80, Math.min(80, y))]); } return { type: "Feature", properties: props, geometry: { type: "LineString", coordinates: ring } }; } const r = 0.5 + rnd(50) / 10; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; ring.push([c[0] + Math.cos(a) * r * (0.6 + rnd(40) / 100), Math.max(-84, Math.min(84, c[1] + Math.sin(a) * r * 0.5))]); } ring.push(ring[0]); return { type: "Feature", properties: props, geometry: { type: "Polygon", coordinates: [ring] } }; }
let h = 235, tiles = 0, feats = 0, bytes = 0;
for (let round = 0; round < 4; round++) {
  const fc = { type: "FeatureCollection", features: Array.from({ length: 2500 }, (_, i) => feature(i + round)) };
  const index = new geojsonvt(fc, { maxZoom: 6, indexMaxZoom: 4, indexMaxPoints: 200, tolerance: 3 + round, extent: 4096, buffer: 64 });
  for (let z = 0; z <= 5; z++) for (let k = 0; k < 14; k++) { const x = rnd(1 << z), y = rnd(1 << z), tile = index.getTile(z, x, y); if (!tile || !tile.features.length) { h = hash(h, "-"); continue; } tiles++;
    const buf: Uint8Array = vtpbf.fromGeojsonVt({ geo: tile }, { version: 2 }); bytes += buf.length; const vt = new VectorTile(new Pbf(buf)), layer = vt.layers.geo; let s = z + "/" + x + "/" + y + ":" + buf.length + ":" + layer.length + ":" + layer.extent;
    for (let f = 0; f < layer.length; f += 1 + (layer.length >> 4)) { const ft = layer.feature(f), g = ft.loadGeometry(), gj = ft.toGeoJSON(x, y, z), bb = ft.bbox(); feats++; s += ";" + ft.type + ":" + ft.properties.name + ":" + ft.properties.size + ":" + g.length + ":" + (g[0] ? g[0].length + "," + g[0][0].x + "," + g[0][0].y : "") + ":" + bb.join(",") + ":" + gj.geometry.type + ":" + JSON.stringify(gj.geometry.coordinates).length; }
    h = hash(h, s); }
}
console.log("tiles", tiles, "features", feats, "bytes", bytes, "hash", h);
