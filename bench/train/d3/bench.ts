// d3-array + d3-scale + d3-format (+ d3-interpolate, d3-time, d3-time-format, d3-color): the data side of charts over generated
// series: extents, quantiles, bins, group / rollup, bisect, ticks; linear / log / time / band / ordinal / quantize scales;
// number and date formatting; colour interpolation.
import { extent, mean, median, deviation, quantile, bin, group, rollup, bisector, ticks, sum, max, min, cumsum, range, ascending, descending, least, greatest, pairs, cross, zip, shuffler, InternMap } from "d3-array";
import { scaleLinear, scaleLog, scalePow, scaleTime, scaleUtc, scaleBand, scalePoint, scaleOrdinal, scaleQuantize, scaleQuantile, scaleThreshold, scaleSequential } from "d3-scale";
import { format, formatPrefix, precisionFixed, precisionRound } from "d3-format";
import { interpolateRgb, interpolateHcl, interpolateNumber, interpolateString, piecewise } from "d3-interpolate";
import { utcFormat, utcParse } from "d3-time-format";
import { utcDay, utcMonth, utcHour } from "d3-time";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type P = { t: Date; v: number; cat: string; region: string };
const fmts = [format(",.2f"), format(".3s"), format("+.1%"), format("08.3f"), format("$,.0f"), format(".4e"), format("#x"), format(" >12,.1f"), format("~s"), format(".3~g")];
const dfmt = [utcFormat("%Y-%m-%d %H:%M"), utcFormat("%a %b %e, %Y"), utcFormat("%j %U %I %p %Z"), utcFormat("%x %X")], dparse = utcParse("%Y-%m-%d %H:%M");
let h = 43, acc = 0;
for (let round = 0; round < 80; round++) {
  const data: P[] = [];
  let v = 100;
  for (let i = 0; i < 1500; i++) { v = Math.max(1, v + rnd(21) - 10 + (i % 97 == 0 ? 60 : 0)); data.push({ t: new Date(Date.UTC(2024, 0, 1) + i * 3600000 * (1 + round % 3)), v: v + rnd(100) / 100, cat: word(), region: ["eu", "us", "apac"][rnd(3)] }); }
  const vs = data.map((d) => d.v);
  const [lo, hi] = extent(vs) as [number, number];
  acc += lo + hi + mean(vs)! + median(vs)! + deviation(vs)! + quantile(vs.slice().sort(ascending), 0.9)! + sum(vs) % 1000 + max(data, (d) => d.v)! - min(data, (d) => d.v)!;
  const bins = bin<P, number>().value((d) => d.v).thresholds(20)(data);
  h = hash(h, bins.map((b) => b.length + "@" + b.x0).join());
  const byCat = rollup(data, (g) => ({ n: g.length, s: sum(g, (d) => d.v) }), (d) => d.region, (d) => d.cat);
  for (const [r, m] of byCat) for (const [c, o] of m) { acc += o.n; if (o.n > 30) h = hash(h, r + c + fmts[0](o.s)); }
  const g = group(data, (d) => utcDay.floor(d.t).getTime()); acc += g.size + least(data, (a, b) => a.v - b.v)!.v + greatest(data, (d) => d.v)!.v;
  const bis = bisector((d: P) => d.t).left;
  for (let k = 0; k < 300; k++) acc += bis(data, new Date(data[0].t.getTime() + rnd(1500) * 3600000));
  const x = scaleUtc().domain(extent(data, (d) => d.t) as [Date, Date]).range([0, 960]).nice(), y = scaleLinear().domain([lo, hi]).nice().range([500, 0]), yl = scaleLog().domain([1, hi * 10]).range([0, 500]).clamp(true), yp = scalePow().exponent(0.5).domain([0, hi]).range([0, 100]);
  for (const d of data) acc += Math.round(x(d.t)) + Math.round(y(d.v)) + Math.round(yl(d.v)) + Math.round(yp(d.v) * 10);
  h = hash(h, x.ticks(8).map(dfmt[round % 4]).join("|") + y.ticks(6).map(y.tickFormat(6, "s")).join() + yl.ticks(5).map(yl.tickFormat(5, ".0e")).join() + ticks(lo, hi, 7).join() + x.invert(480).toISOString() + utcMonth.count(x.domain()[0], x.domain()[1]) + utcHour.offset(data[3].t, 5).getTime());
  const cats = Array.from(new Set(data.map((d) => d.cat))).sort();
  const band = scaleBand().domain(cats).range([0, 800]).padding(0.1), pt = scalePoint().domain(cats).range([0, 800]), col = scaleOrdinal<string, string>().domain(cats).range(["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728"]);
  const qz = scaleQuantize<string>().domain([lo, hi]).range(["low", "mid", "high"]), ql = scaleQuantile<number>().domain(vs).range([1, 2, 3, 4]), th = scaleThreshold<number, string>().domain([lo + 10, hi - 10]).range(["a", "b", "c"]), seq = scaleSequential(interpolateHcl("steelblue", "brown")).domain([lo, hi]);
  for (let i = 0; i < data.length; i += 3) { const d = data[i]; acc += Math.round(band(d.cat)! + band.bandwidth() + pt(d.cat)!) + ql(d.v); h = hash(h, col(d.cat) + qz(d.v) + th(d.v) + (i % 30 == 0 ? seq(d.v) + fmts[i % fmts.length](d.v * (i % 7 == 0 ? 1e6 : 0.01)) : "")); }
  const ramp = piecewise(interpolateRgb.gamma(2.2), ["red", "#00ff88", "rgb(10,20,200)"]), istr = interpolateString("translate(0px, 10px) scale(1)", "translate(300px, 5px) scale(2.5)"), inum = interpolateNumber(lo, hi);
  for (let k = 0; k <= 50; k++) h = hash(h, ramp(k / 50) + istr(k / 50) + fmts[k % fmts.length](inum(k / 50)));
  const parsed = dparse(dfmt[0](data[round].t)); acc += parsed ? parsed.getTime() % 1000 : -1;
  h = hash(h, formatPrefix(",.0", 1e6)(hi * 12345) + precisionFixed(0.05) + precisionRound(0.01, 1.01) + cumsum(vs.slice(0, 5)).join() + pairs(range(5)).length + cross([1, 2], ["a", "b"]).length + zip([1, 2], [3, 4]).join(";") + descending(1, 2) + new InternMap([[new Date(0), 1]]).get(new Date(0)));
}
console.log("acc", Math.round(acc), "hash", h);
