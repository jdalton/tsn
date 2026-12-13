// satellite.js + suncalc: propagate satellites from two-line element sets (SGP4), convert positions between frames and to
// look angles for ground stations, and compute sun / moon positions, phases and rise / set times for fixed instants.
import * as satelliteNs from "satellite.js";
import * as SunCalcNs from "suncalc";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const satellite: any = (satelliteNs as any).twoline2satrec ? satelliteNs : (satelliteNs as any).default, SunCalc: any = (SunCalcNs as any).default ?? SunCalcNs;
const tles = [["1 25544U 98067A   19156.50900463  .00003075  00000-0  59442-4 0  9992", "2 25544  51.6433  59.2583 0008217  16.4489 347.6017 15.51174618173442"], ["1 20580U 90037B   19154.54417803  .00000557  00000-0  21859-4 0  9990", "2 20580  28.4699 356.4391 0002834 126.6923 330.2957 15.09299865411326"], ["1 43013U 17073A   19155.45083843  .00000013  00000-0  27060-4 0  9995", "2 43013  98.7250  93.8520 0001268  92.7470 267.3848 14.19552572 80193"], ["1 28654U 05018A   19155.47419439  .00000043  00000-0  48163-4 0  9993", "2 28654  99.1146 190.8350 0013888 337.0795  22.9725 14.12501077723368"], ["1 39084U 13008A   19155.47330243  .00000013  00000-0  12967-4 0  9993", "2 39084  98.2038 225.5730 0001219  95.8320 264.3013 14.57107008335418"]];
const recs = tles.map(t => satellite.twoline2satrec(t[0], t[1])), sites = [[52.52, 13.4, 0.034], [-33.87, 151.2, 0.02], [35.68, 139.7, 0.04], [64.13, -21.9, 0.01], [0, -78.5, 2.8]];
const f = (x: number) => (Number.isFinite(x) ? x.toFixed(4) : String(x));
let h = 213, acc = 0, visible = 0;
const t0 = Date.UTC(2019, 5, 5, 12, 0, 0);
for (let i = 0; i < 80000; i++) {
  const date = new Date(t0 + i * 37000), rec = recs[i % recs.length], pv = satellite.propagate(rec, date);
  if (!pv || !pv.position) { acc++; continue; }
  const gmst = satellite.gstime(date), geo = satellite.eciToGeodetic(pv.position, gmst), ecf = satellite.eciToEcf(pv.position, gmst), site = sites[i % sites.length], obs = { latitude: satellite.degreesToRadians(site[0]), longitude: satellite.degreesToRadians(site[1]), height: site[2] }, look = satellite.ecfToLookAngles(obs, ecf), dop = satellite.dopplerFactor(satellite.geodeticToEcf(obs), ecf, satellite.eciToEcf(pv.velocity, gmst));
  if (look.elevation > 0) visible++;
  if (i % 16 == 0) h = hash(h, f(pv.position.x) + f(pv.velocity.z) + f(satellite.degreesLat(geo.latitude)) + f(satellite.degreesLong(geo.longitude)) + f(geo.height) + f(look.azimuth) + f(look.elevation) + f(look.rangeSat) + dop.toFixed(8));
  if (i % 40 == 0) { const sp = SunCalc.getPosition(date, site[0], site[1]), times = SunCalc.getTimes(date, site[0], site[1], site[2] * 1000), mp = SunCalc.getMoonPosition(date, site[0], site[1]), mi = SunCalc.getMoonIllumination(date), mt = SunCalc.getMoonTimes(date, site[0], site[1], true);
    h = hash(h, f(sp.azimuth) + f(sp.altitude) + (isNaN(times.sunrise.getTime()) ? "none" : Math.round(times.sunrise.getTime() / 1000)) + ":" + (isNaN(times.solarNoon.getTime()) ? "" : Math.round(times.solarNoon.getTime() / 1000)) + ":" + (isNaN(times.goldenHour.getTime()) ? "" : Math.round(times.goldenHour.getTime() / 60000)) + f(mp.altitude) + f(mp.distance) + f(mi.fraction) + f(mi.phase) + (mt.rise ? Math.round(mt.rise.getTime() / 60000) : mt.alwaysUp ? "up" : "-") + (mt.set ? Math.round(mt.set.getTime() / 60000) : "")); }
}
console.log("acc", acc, "visible", visible, "hash", h);
