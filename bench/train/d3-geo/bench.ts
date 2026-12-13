// d3-array + d3-color + d3-interpolate + d3-time + d3-ease + d3-geo: statistics, binning, grouping and bisection over
// generated series; colour interpolation in several spaces; UTC time intervals; easings; map projections and great-circle math.
import { extent, mean, median, deviation, quantile, bin, group, rollup, rollups, bisector, ticks, sum, cumsum, range, ascending, descending, least, greatest, pairs, cross, zip, InternMap, groupSort, flatGroup, nice, tickStep, blur, fsum, rank, minIndex, quickselect, merge, intersection, union } from "d3-array";
import { color, rgb, hsl, lab, hcl, cubehelix } from "d3-color";
import { interpolate, interpolateRgb, interpolateHcl, interpolateLab, interpolateNumber, interpolateString, interpolateObject, piecewise, quantize, interpolateBasis, interpolateRgbBasis, interpolateZoom } from "d3-interpolate";
import { utcDay, utcMonth, utcWeek, utcHour, utcYear, utcMonday, utcMinute, utcTicks } from "d3-time";
import { easeCubicInOut, easeElasticOut, easeBounceOut, easeBackInOut, easePolyIn, easeExpOut, easeSinInOut } from "d3-ease";
import { geoMercator, geoOrthographic, geoEqualEarth, geoAlbers, geoPath, geoDistance, geoInterpolate, geoArea, geoCentroid, geoBounds, geoContains, geoGraticule, geoCircle, geoLength } from "d3-geo";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: any) => (x == null ? "-" : typeof x === "number" ? (Number.isFinite(x) ? x.toFixed(4) : String(x)) : String(x));
let h = 142, acc = 0;
const eases = [easeCubicInOut, easeElasticOut, easeBounceOut, easeBackInOut, easePolyIn.exponent(3), easeExpOut, easeSinInOut];
for (let i = 0; i < 300; i++) {
  const rows = range(400).map(k => ({ k, v: rnd(100000) / 100, g: words[rnd(6)], s: words[10 + rnd(4)], t: new Date(Date.UTC(2020, 0, 1) + rnd(3 * 365) * 86400000 + rnd(86400) * 1000) }));
  const vs = rows.map(r => r.v), sorted = vs.slice().sort(ascending), bis = bisector((r: any) => r.v).center;
  const bins = bin().thresholds(12)(vs), by = rollup(rows, g => ({ n: g.length, m: mean(g, r => r.v) }), r => r.g, r => r.s), flat = flatGroup(rows, r => r.g, r => r.s);
  h = hash(h, extent(vs).map(f).join() + f(mean(vs)) + f(median(vs)) + f(deviation(vs)) + f(quantile(sorted, 0.9)) + bins.map(b => b.length).join(".") + [...by].map(([k, m]) => k + [...m.values()].map(x => x.n).join("")).sort().join() + flat.length + ticks(sorted[0], sorted[399], 7).join() + f(tickStep(0, sorted[399], 9)) + nice(sorted[0], sorted[399], 5).join());
  h = hash(h, f(sum(vs)) + f(fsum(vs)) + f(cumsum(vs)[199]) + least(rows, r => r.v)!.k + ":" + greatest(rows, (a, b) => ascending(a.v, b.v))!.k + ":" + bis(rows.slice().sort((a, b) => a.v - b.v), 500) + ":" + groupSort(rows, g => median(g, r => r.v), r => r.g).join() + pairs(vs.slice(0, 5), (a, b) => b - a).map(f).join() + cross([1, 2], ["a", "b"]).length + zip(vs.slice(0, 3), sorted.slice(0, 3)).length + rollups(rows, g => g.length, r => utcMonth(r.t).getTime()).length + rank(vs.slice(0, 6)).join("") + minIndex(vs) + f(quickselect(vs.slice(), 200)[200]) + merge([[1], [2, 3]]).length + [...intersection(rows.map(r => r.g), ["alpha", "beta"])].length + union([1, 2], [2, 3]).size + f(blur(Float64Array.from(vs.slice(0, 32)), 2)[5]));
  const im = new InternMap<Date, number>([], d => d.getTime()); for (const r of rows) { const d = utcWeek(r.t); im.set(d, (im.get(d) ?? 0) + 1); } acc += im.size + [...group(rows, r => utcYear(r.t).getUTCFullYear())].length;
  const d0 = rows[0].t, d1 = rows[1].t > d0 ? rows[1].t : new Date(d0.getTime() + 86400000 * 40); h = hash(h, utcDay.count(d0, d1) + ":" + utcMonday.floor(d0).toISOString() + utcHour.offset(d0, 30).toISOString() + utcMonth.range(d0, d1).length + utcTicks(d0, d1, 6).length + utcMinute.every(15)!.round(d0).toISOString() + utcDay.ceil(d0).getTime());
  const c1 = rgb(rnd(256), rnd(256), rnd(256)), c2 = hsl(rnd(360), rnd(100) / 100, rnd(100) / 100), t = rnd(100) / 100;
  h = hash(h, interpolateRgb(c1, c2)(t) + interpolateHcl(c1, c2)(t) + interpolateLab(c1, c2)(t) + c1.formatHex() + c2.formatRgb() + lab(c1).l.toFixed(3) + hcl(c2).c.toFixed(3) + cubehelix(c1).h.toFixed(2) + color("steelblue")!.brighter(t).formatHsl() + c1.darker(0.5).copy({ opacity: 0.5 }).formatRgb() + color("#" + word())?.formatHex() + c2.displayable());
  h = hash(h, interpolateString("translate(" + rnd(100) + "px, 5em) rotate(" + rnd(360) + "deg)", "translate(20px, 7em) rotate(0deg)")(t) + JSON.stringify(interpolateObject({ a: 1, b: [1, 2], c: "#000" }, { a: 9, b: [5, 6], c: "#fff" })(t)) + f(piecewise(interpolateNumber, [0, 10, 3])(t)) + quantize(interpolate("red", "blue"), 4).join() + f(interpolateBasis([1, 5, 2, 8])(t)) + interpolateRgbBasis(["#f00", "#0f0", "#00f"])(t) + (interpolateZoom([0, 0, 10], [50, 50, 5])(t) as number[]).map(f).join() + eases.map(e => f(e(t))).join());
  const proj = [geoMercator().scale(150).translate([480, 250]), geoOrthographic().rotate([rnd(360), -20]).clipAngle(90), geoEqualEarth(), geoAlbers().parallels([20, 50])][i % 4], a: [number, number] = [rnd(3600) / 10 - 180, rnd(1600) / 10 - 80], b: [number, number] = [rnd(3600) / 10 - 180, rnd(1600) / 10 - 80];
  const poly: any = { type: "Polygon", coordinates: [[[a[0], a[1]], [a[0] + 10, a[1]], [a[0] + 10, a[1] + 8], [a[0], a[1] + 8], [a[0], a[1]]]] }, path = geoPath(proj), pa = proj(a), inv = pa && proj.invert ? proj.invert(pa) : null;
  h = hash(h, (pa ? pa.map(f).join() : "clip") + (inv ? inv.map(f).join() : "") + f(geoDistance(a, b)) + geoInterpolate(a, b)(t).map(f).join() + f(geoArea(poly)) + geoCentroid(poly).map(f).join() + geoBounds(poly).flat().map(f).join() + geoContains(poly, [a[0] + 5, a[1] + 4]) + (path(poly) ?? "").length + f(path.area(poly)) + (path(geoCircle().center(b).radius(5 + rnd(20)).precision(10)()) ?? "").length + f(geoLength({ type: "LineString", coordinates: [a, b] })) + (i % 30 == 0 ? (path(geoGraticule().step([30, 30])()) ?? "").length : ""));
}
console.log("acc", acc, "hash", h);
