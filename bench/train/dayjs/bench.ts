// dayjs: parse generated timestamps and ISO strings in UTC, format them with many tokens, add / subtract / startOf / endOf,
// diff in every unit, compare, and use the customParseFormat, duration, isoWeek and relativeTime plugins.
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import customParseFormat from "dayjs/plugin/customParseFormat.js";
import duration from "dayjs/plugin/duration.js";
import isoWeek from "dayjs/plugin/isoWeek.js";
import relativeTime from "dayjs/plugin/relativeTime.js";
import advancedFormat from "dayjs/plugin/advancedFormat.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
dayjs.extend(utc); dayjs.extend(customParseFormat); dayjs.extend(duration); dayjs.extend(isoWeek); dayjs.extend(relativeTime); dayjs.extend(advancedFormat);
const units: any[] = ["millisecond", "second", "minute", "hour", "day", "week", "month", "quarter", "year"];
const fmts = ["YYYY-MM-DDTHH:mm:ss.SSS[Z]", "ddd, D MMM YYYY HH:mm", "dddd MMMM Do YY, h:mm A", "YY/M/D H:m:s a", "[Q]Q YYYY [week] W", "X x", "MMM D, YYYY", "HH:mm:ss"];
const base = Date.UTC(2020, 0, 1);
let h = 17, acc = 0;
function pad(n: number): string { return n < 10 ? "0" + n : String(n); }
for (let i = 0; i < 12000; i++) {
  const t = base + rnd(200000000) * 1000 + rnd(1000);
  const d = dayjs.utc(t);
  h = hash(h, d.format(fmts[i % fmts.length]) + d.toISOString());
  const u = units[i % units.length];
  const e = d.add(1 + rnd(40), u).subtract(rnd(5), units[(i + 3) % units.length]);
  acc += e.diff(d, units[(i + 1) % units.length]) + Math.round(e.diff(d, "month", true) * 100) + d.startOf(u).valueOf() % 1000 + d.endOf(u).date() + d.daysInMonth() + d.isoWeek() + d.isoWeekday() + d.day();
  acc += (e.isAfter(d) ? 1 : 0) + (e.isSame(d, "year") ? 2 : 0) + (d.isBefore(e, "month") ? 4 : 0) + d.year() + d.month() + d.hour() + d.millisecond();
  if (i % 4 == 0) {
    const s = d.year() + "-" + pad(d.month() + 1) + "-" + pad(d.date()) + " " + pad(d.hour()) + ":" + pad(d.minute());
    const p = dayjs.utc(s, "YYYY-MM-DD HH:mm"), q = dayjs.utc(pad(d.date()) + "/" + pad(d.month() + 1) + "/" + d.year() + " " + (d.hour() % 12 || 12) + (d.hour() < 12 ? " AM" : " PM"), "DD/MM/YYYY h A", true);
    acc += (p.isValid() ? 1 : 0) + (q.isValid() ? 1 : 0) + p.unix() % 977 + q.hour() + (dayjs.utc(s + "x", "YYYY-MM-DD HH:mm", true).isValid() ? 100 : 0);
    const iso = dayjs.utc(d.toISOString()).set("hour", 3).set("minute", 4).utcOffset(i % 24 * 30 - 360);
    h = hash(h, iso.format() + iso.format("Z ZZ"));
    const du = dayjs.duration(e.diff(d));
    h = hash(h, du.humanize() + du.toISOString() + du.format("D[d] H[h] m[m]") + Math.round(du.asHours()) + d.from(e) + e.to(d, true) + dayjs.duration({ months: i % 14, days: i % 40 }).add(i, "minutes").humanize(true));
  }
}
console.log("acc", acc, "hash", h);
