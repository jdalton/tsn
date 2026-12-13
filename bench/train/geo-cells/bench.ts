// s2-geometry + tz-lookup: S2 cell keys and ids (Hilbert curve), neighbours and key stepping, and time-zone lookup by
// coordinates from a packed table, over generated coordinates.
import s2Ns from "s2-geometry";
import tzNs from "tz-lookup";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const S2: any = (s2Ns as any).S2 ?? (s2Ns as any).default.S2, tz: any = typeof tzNs == "function" ? tzNs : (tzNs as any).default;
// stepping past the end of a face is not supported by the library (it throws)
const step = (key: string, n: number) => { try { return S2.stepKey(key, n); } catch (e) { return "wrap"; } };
let h = 294, acc = 0;
for (let i = 0; i < 30000; i++) {
  const lat = rnd(170000) / 1000 - 85, lng = rnd(360000) / 1000 - 180, level = 1 + rnd(24), key = S2.latLngToKey(lat, lng, level), id = S2.keyToId(key), back = S2.keyToLatLng(key), cell = S2.S2Cell.FromLatLng({ lat, lng }, level), corners = cell.getCornerLatLngs();
  let s = key + ":" + id + ":" + S2.idToKey(id) + ":" + back.lat.toFixed(5) + "," + back.lng.toFixed(5) + ":" + step(key, 1) + ":" + step(key, -1) + ":" + step(key, rnd(40) - 20) + ":" + cell.toHilbertQuadkey() + ":" + corners.map((c: any) => c.lat.toFixed(3)).join(",") + ":" + cell.getNeighbors().map((n: any) => n.face).join("") + ":" + S2.latLngToNeighborKeys(lat, lng, Math.min(level, 12)).join(";").length;
  s += "|" + tz(lat, lng) + ":" + tz(Math.round(lat), Math.round(lng));
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
