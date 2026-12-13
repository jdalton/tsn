// moment: build generated UTC instants, format them with many patterns, parse strings back (strict and forgiving), do
// calendar arithmetic (add / subtract / startOf / endOf / diff), durations, ISO weeks and relative time between two fixed points.
import moment from "moment";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fmts = ["YYYY-MM-DD", "YYYY-MM-DDTHH:mm:ss.SSS[Z]", "dddd, MMMM Do YYYY, h:mm:ss a", "ddd, hA", "[Q]Q-YYYY", "GGGG-[W]WW-E", "DDDD/YYYY", "X", "x", "MMM D, YY", "HH:mm:ss", "Do [of] MMMM", "YYYY-DDDD", "L LT", "llll"];
const units: any[] = ["years", "months", "weeks", "days", "hours", "minutes", "seconds", "quarters"], spans: any[] = ["year", "month", "week", "isoWeek", "day", "hour", "quarter"];
function inst(): moment.Moment { return moment.utc(Date.UTC(1990 + rnd(50), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60), rnd(1000))); }
const ref = moment.utc("2024-02-29T12:00:00Z");
let h = 80, valid = 0, bytes = 0, acc = 0;
for (let i = 0; i < 9000; i++) {
  const m = inst(), f = fmts[i % fmts.length], s = m.format(f); bytes += s.length; h = hash(h, s);
  const back = moment.utc(s, f, i % 2 == 0); if (back.isValid()) valid++;
  const n = m.clone().add(rnd(40) - 20, units[i % units.length]).subtract(rnd(100), "minutes").startOf(spans[i % spans.length]);
  const e = n.clone().endOf(spans[(i + 3) % spans.length]);
  acc += e.diff(n, "hours") + m.diff(ref, units[(i + 1) % 7]) + m.isoWeek() + m.dayOfYear() + m.daysInMonth() + (m.isLeapYear() ? 1 : 0) + (m.isBefore(ref) ? 1 : 0) + (m.isBetween(n, e, "day", "[]") ? 1 : 0) + m.quarter() + m.weekday();
  h = hash(h, n.toISOString() + e.format("YYYY-MM-DD HH:mm") + m.from(ref) + ref.to(m, true) + m.utcOffset(i % 3 == 0 ? 330 : -480).format("YYYY-MM-DDTHH:mm:ssZ"));
  const d = moment.duration(rnd(100000000), "seconds").add(rnd(90), "days"); h = hash(h, d.toISOString() + d.humanize() + Math.floor(d.asHours()) + ":" + d.minutes());
  if (i % 4 == 0) { const p = moment.utc(["2024-01-15 10:20", "15/01/2024", "Jan 5 2021 3pm", "2021-02-30", "garbage", "2020-W10-3"][rnd(6)] , ["YYYY-MM-DD HH:mm", "DD/MM/YYYY", "MMM D YYYY ha", moment.ISO_8601], true); h = hash(h, p.isValid() ? p.format() : "invalid:" + p.invalidAt()); }
}
console.log("valid", valid, "bytes", bytes, "acc", acc, "hash", h, moment.max(inst(), inst()).isValid(), moment.version.length > 0);
