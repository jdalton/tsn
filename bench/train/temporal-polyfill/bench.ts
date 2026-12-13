// temporal-polyfill: the Temporal API — plain dates, times, date-times, durations, instants and zoned date-times
// built from generated fields; arithmetic, rounding, differences, comparisons and ISO string round trips.
import { Temporal } from "temporal-polyfill";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const zones = ["UTC", "America/New_York", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney", "Asia/Kolkata"], units = ["years", "months", "weeks", "days", "hours", "minutes"] as const;
let h = 256, acc = 0;
for (let i = 0; i < 2200; i++) {
  const d = Temporal.PlainDate.from({ year: 1950 + rnd(120), month: 1 + rnd(12), day: 1 + rnd(28) }), t = Temporal.PlainTime.from({ hour: rnd(24), minute: rnd(60), second: rnd(60), millisecond: rnd(1000) }), dt = d.toPlainDateTime(t);
  const dur = Temporal.Duration.from({ [units[i % 6]]: 1 + rnd(40), hours: rnd(30), minutes: rnd(90) }), d2 = d.add({ months: rnd(30), days: rnd(400) }, { overflow: "constrain" }), dt2 = dt.add(dur).subtract({ days: rnd(20) });
  let s = d.toString() + "|" + dt.toString({ smallestUnit: "second" }) + "|" + d2.toString() + "|" + d.until(d2, { largestUnit: i % 2 ? "years" : "weeks" }).toString() + "|" + dt.since(dt2, { largestUnit: "days", smallestUnit: "minutes", roundingMode: "halfExpand" }).toString() + "|" + d.dayOfWeek + ":" + d.dayOfYear + ":" + d.weekOfYear + ":" + d.daysInMonth + ":" + d.inLeapYear + "|" + Temporal.PlainDate.compare(d, d2) + "|" + dt.round({ smallestUnit: "hour", roundingMode: "ceil" }).toString() + "|" + t.add({ minutes: 1000 + i }).toString() + "|" + d.with({ day: 31 }, { overflow: "constrain" }).toString() + "|" + d.toPlainYearMonth().add({ months: i % 40 }).toString() + "|" + d.toPlainMonthDay().toString() + "|" + dur.total({ unit: "hours", relativeTo: dt }).toFixed(3) + "|" + dur.round({ largestUnit: "days", smallestUnit: "hours", relativeTo: d }).toString() + "|" + dur.negated().abs().toString();
  const z = dt.toZonedDateTime(zones[i % zones.length], { disambiguation: "compatible" }), ins = z.toInstant(), z2 = z.withTimeZone(zones[(i + 2) % zones.length]).add({ hours: 30 + i % 50 }); s += "|" + z.toString() + "|" + ins.toString() + "|" + ins.epochMilliseconds + "|" + z2.toString({ timeZoneName: "never" }) + "|" + z.offset + "|" + z.hoursInDay + "|" + z.startOfDay().toInstant().epochMilliseconds % 100000 + "|" + z.until(z2, { largestUnit: "hours" }).hours + "|" + Temporal.Instant.from(ins.toString()).equals(ins) + "|" + Temporal.PlainDateTime.from(dt.toString()).equals(dt) + "|" + Temporal.ZonedDateTime.from(z.toString()).epochNanoseconds % 1000n + "|" + Temporal.Duration.compare(dur, { hours: 500 }, { relativeTo: d });
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
