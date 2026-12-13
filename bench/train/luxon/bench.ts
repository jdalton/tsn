// luxon: DateTime / Duration / Interval work in UTC and fixed offsets: construct from millis, ISO, SQL, RFC 2822 and custom
// formats, format with tokens and ISO variants, arithmetic, startOf / endOf, diffs in several units, interval splitting.
import { DateTime, Duration, Interval, FixedOffsetZone, Settings } from "luxon";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
Settings.defaultZone = "utc"; Settings.defaultLocale = "en-US";
const units: any[] = ["years", "quarters", "months", "weeks", "days", "hours", "minutes", "seconds"];
const fmts = ["yyyy-LL-dd'T'HH:mm:ss.SSS", "ccc, d LLL yyyy HH:mm", "cccc LLLL d yy, h:mm a", "yy/L/d H:m:s", "'Q'q yyyy 'week' W", "X x", "LLL d, yyyy", "HH:mm:ss ZZ", "kkkk-'W'WW-c", "ooo"];
const base = Date.UTC(2020, 0, 1);
let h = 44, acc = 0;
for (let i = 0; i < 1500; i++) {
  const t = base + rnd(200000000) * 1000 + rnd(1000);
  const d = DateTime.fromMillis(t, { zone: i % 5 == 0 ? FixedOffsetZone.instance((i % 24) * 30 - 360) : "utc" });
  h = hash(h, d.toFormat(fmts[i % fmts.length]) + d.toISO() + (i % 7 == 0 ? d.toRFC2822() + d.toSQL() + d.toISOWeekDate() + d.toHTTP() : ""));
  const u = units[i % units.length];
  const e = d.plus({ [u]: 1 + rnd(40) }).minus({ [units[(i + 3) % units.length]]: rnd(5) });
  const diff = e.diff(d, ["months", "days", "hours"]);
  acc += Math.round(e.diff(d, units[(i + 1) % units.length]).as(units[(i + 1) % units.length])) + diff.months + diff.days + d.startOf(u.slice(0, -1)).toMillis() % 1000 + d.endOf(u.slice(0, -1)).day + d.daysInMonth! + d.weekNumber + d.weekday + d.ordinal + (d.isInLeapYear ? 1 : 0);
  acc += (e > d ? 1 : 0) + (e.hasSame(d, "year") ? 2 : 0) + d.year + d.month + d.hour + d.millisecond + d.offset;
  if (i % 4 == 0) {
    const iso = d.toUTC().toISO()!;
    const p = DateTime.fromISO(iso), q = DateTime.fromFormat(d.toFormat("dd/LL/yyyy h:mm a"), "dd/LL/yyyy h:mm a"), s = DateTime.fromSQL(d.toUTC().toSQL({ includeOffset: false })!), r = DateTime.fromRFC2822(d.toRFC2822()!), bad = DateTime.fromISO(iso.replace("T", "X"));
    acc += (p.isValid ? 1 : 0) + (q.isValid ? 1 : 0) + (s.isValid ? 1 : 0) + (r.isValid ? 1 : 0) + (bad.isValid ? 100 : 0) + p.toSeconds() % 977 + q.hour; h = hash(h, String(bad.invalidReason));
    const du = Duration.fromMillis(Math.abs(e.toMillis() - d.toMillis())).shiftTo("days", "hours", "minutes", "seconds");
    h = hash(h, du.toISO() + du.toFormat("d'd' hh:mm:ss") + Math.round(du.as("hours")) + du.toHuman() + Duration.fromObject({ months: i % 14, days: i % 40 }).plus({ minutes: i }).normalize().toISO() + Duration.fromISO("P1Y2M3DT4H5M6S").as("days"));
    const iv = Interval.fromDateTimes(d < e ? d : e, d < e ? e : d);
    acc += iv.splitBy({ days: 3 + (i % 5) }).length % 50 + Math.round(iv.length("hours")) % 100 + (iv.contains(d.plus({ hours: 1 })) ? 1 : 0) + iv.count("months");
    h = hash(h, iv.toISO().slice(0, 40) + d.setLocale("en-US").toRelativeCalendar({ base: e }) + d.toRelative({ base: e, unit: "days" }));
  }
}
console.log("acc", acc, "hash", h);
