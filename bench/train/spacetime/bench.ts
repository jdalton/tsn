// spacetime: zoned date arithmetic from explicit epochs and IANA names (its own DST tables, no Intl): add / subtract,
// startOf / endOf, diff, goto another zone, formatting, and progress / season / quarter queries.
import spacetimeNs from "spacetime";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const spacetime: any = (spacetimeNs as any).default ?? spacetimeNs;
const zones = ["UTC", "America/New_York", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney", "America/Sao_Paulo", "Asia/Kolkata", "Africa/Cairo", "Pacific/Auckland", "America/Los_Angeles"], units = ["day", "week", "month", "hour", "minute", "year", "quarter"], fmts = ["iso", "nice", "numeric-us", "{day} {date-ordinal} {month} {year} {hour-24-pad}:{minute-pad} {offset}", "yyyy.MM.dd HH:mm:ss", "{time} {day-short} {month-short} {iso-year}"];
let h = 232, acc = 0;
for (let i = 0; i < 900; i++) {
  const e = Date.UTC(1990 + rnd(40), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60)), z = zones[i % zones.length], a = spacetime(e, z), u = units[i % units.length];
  const b = a.add(1 + rnd(40), u).subtract(rnd(20), units[(i + 3) % units.length]).startOf(units[i % 6]), c = a.goto(zones[(i + 3) % zones.length]), d = a.endOf(i % 2 ? "month" : "week").next("day");
  let s = a.format(fmts[i % fmts.length]) + "|" + b.format("iso") + "|" + c.format("nice") + "|" + c.offset() + "|" + d.format("numeric-uk") + "|" + a.diff(b, i % 2 ? "day" : "hour") + "|" + a.isBefore(b) + a.isSame(c, "day") + a.inDST() + a.hasDST() + a.leapYear() + "|" + a.dayOfYear() + ":" + a.week() + ":" + a.quarter() + ":" + a.season() + ":" + a.dayName() + ":" + a.monthName() + ":" + a.hour12() + a.ampm() + "|" + Math.round(a.progress().year * 1e6) + "|" + a.epoch + ":" + b.epoch;
  if (i % 5 == 0) { const p = spacetime(a.format("{year}-{iso-month}-{date-pad} {hour-24-pad}:{minute-pad}"), z), q = spacetime([2000 + i % 30, i % 12, 1 + i % 28, i % 24], z).time(1 + i % 12 + ":3" + i % 10 + "pm").day(i % 7).month(i % 12); s += "|" + (p.epoch - a.startOf("minute").epoch) + "|" + q.format("iso") + "|" + a.since(b).rounded + "|" + JSON.stringify(a.diff(d)).length + "|" + a.every("week", a.add(2, "month")).length; }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
