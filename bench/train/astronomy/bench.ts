// astronomy-engine + suncalc: positions of the Sun, Moon and planets for generated instants and observers — equatorial and
// horizontal coordinates, rise / set searches, moon phases, seasons, eclipses, elongations and constellations.
import * as Astronomy from "astronomy-engine";
import * as SunCalcNs from "suncalc";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const A: any = (Astronomy as any).MakeTime ? Astronomy : (Astronomy as any).default, SunCalc: any = (SunCalcNs as any).getTimes ? SunCalcNs : (SunCalcNs as any).default;
const bodies = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"], f = (x: number) => x.toFixed(6);
let h = 236, acc = 0;
for (let i = 0; i < 500; i++) {
  const t = A.MakeTime(new Date(Date.UTC(1990 + rnd(60), rnd(12), 1 + rnd(28), rnd(24), rnd(60)))), obs = new A.Observer(rnd(1600) / 10 - 80, rnd(3600) / 10 - 180, rnd(2000));
  let s = t.toString() + "|" + f(t.ut) + "|" + f(t.tt);
  for (let b = 0; b < bodies.length; b++) { const eq = A.Equator(bodies[b], t, obs, true, true), hor = A.Horizon(t, obs, eq.ra, eq.dec, "normal"); s += "|" + f(eq.ra) + "," + f(eq.dec) + "," + f(eq.dist) + "," + f(hor.altitude) + "," + f(hor.azimuth); if (b > 1) { const il = A.Illumination(bodies[b], t); s += "," + f(il.mag) + "," + f(il.phase_angle); } }
  const b = bodies[i % 9], rise = A.SearchRiseSet(b, obs, +1, t, 2), set = A.SearchRiseSet(b, obs, -1, t, 2), tr = A.SearchHourAngle(b, obs, 0, t); s += "|" + (rise ? f(rise.ut) : "none") + "|" + (set ? f(set.ut) : "none") + "|" + f(tr.time.ut) + "," + f(tr.hor.altitude);
  s += "|" + f(A.MoonPhase(t)) + "|" + f(A.SearchMoonPhase(180, t, 40).ut) + "|" + A.SearchMoonQuarter(t).quarter + "|" + f(A.SearchLunarApsis(t).dist_km);
  if (i % 4 == 0) { const se = A.Seasons(1990 + i % 60), le = A.SearchLunarEclipse(t), ge = A.SearchGlobalSolarEclipse(t), el = A.SearchMaxElongation(i % 8 ? "Venus" : "Mercury", t), co = A.Constellation(A.Equator("Mars", t, obs, false, false).ra, 10), hv = A.HelioVector("Jupiter", t), ec = A.Ecliptic(A.GeoVector("Saturn", t, true)), lib = A.Libration(t); s += "|" + f(se.mar_equinox.ut) + "," + f(se.dec_solstice.ut) + "|" + le.kind + f(le.peak.ut) + "|" + ge.kind + f(ge.peak.ut) + "|" + f(el.elongation) + el.visibility + "|" + co.symbol + "|" + f(hv.x) + f(hv.y) + f(hv.z) + "|" + f(ec.elon) + "|" + f(lib.elat) + f(lib.diam_deg) + "|" + f(A.SiderealTime(t)) + "|" + f(A.JupiterMoons(t).io.x); }
  { const d = t.date, la = obs.latitude, lo = obs.longitude, tm = SunCalc.getTimes(d, la, lo), sp = SunCalc.getPosition(d, la, lo), mp = SunCalc.getMoonPosition(d, la, lo), mi = SunCalc.getMoonIllumination(d); s += "|" + [tm.solarNoon, tm.nadir, tm.sunrise, tm.dusk, tm.goldenHour].map((x: Date | null) => x ? Math.round(x.getTime() / 1000) : "none").join(",") + "|" + f(sp.azimuth) + f(sp.altitude) + f(mp.distance) + f(mp.parallacticAngle) + f(mi.fraction) + f(mi.phase); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
