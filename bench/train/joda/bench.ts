// @js-joda/core: local dates, times, durations and periods; arithmetic, adjusters, parsing and pattern formatting
// (no zone data, no clock: every value is built from generated fields).
import { LocalDate, LocalDateTime, LocalTime, Duration, Period, DateTimeFormatter, ChronoUnit, TemporalAdjusters, DayOfWeek, YearMonth, Year, Instant, ZoneOffset, ZonedDateTime, ChronoField, IsoFields, Month } from "@js-joda/core";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f1 = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS"), f2 = DateTimeFormatter.ofPattern("d/M/yy H:m"), f3 = DateTimeFormatter.ofPattern("yyyyMMdd"), f4 = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
let h = 226, acc = 0;
for (let i = 0; i < 16000; i++) {
  const d = LocalDate.of(1900 + rnd(250), 1 + rnd(12), 1 + rnd(28)), t = LocalTime.of(rnd(24), rnd(60), rnd(60), rnd(1000) * 1000000), dt = LocalDateTime.of(d, t);
  const d2 = d.plusDays(rnd(5000) - 2500).plusMonths(rnd(30)).minusWeeks(rnd(9)).withDayOfMonth(1 + rnd(28)), p = Period.between(d, d2), dur = Duration.between(dt, d2.atTime(t.plusMinutes(rnd(900))));
  let s = dt.format(f1) + "|" + dt.format(f2) + "|" + d2.toString() + "|" + p.toString() + "|" + p.normalized().toTotalMonths() + "|" + dur.toString() + "|" + dur.toHours() + "|" + ChronoUnit.DAYS.between(d, d2) + "|" + ChronoUnit.WEEKS.between(d, d2) + "|" + d.dayOfWeek().toString() + d.dayOfYear() + d.isLeapYear() + d.lengthOfMonth();
  s += "|" + d.with(TemporalAdjusters.lastDayOfMonth()).toString() + d.with(TemporalAdjusters.next(DayOfWeek.FRIDAY)).toString() + d.with(TemporalAdjusters.firstInMonth(DayOfWeek.MONDAY)).dayOfMonth() + d.with(TemporalAdjusters.firstDayOfNextYear()).toString() + "|" + d.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR) + ":" + d.get(IsoFields.QUARTER_OF_YEAR) + ":" + d.get(ChronoField.ALIGNED_WEEK_OF_YEAR) + ":" + t.get(ChronoField.MINUTE_OF_DAY) + ":" + d.toEpochDay();
  const parsed = LocalDateTime.parse(dt.format(f4)), pd = LocalDate.parse(d.format(f3), f3), pt = LocalTime.parse(t.truncatedTo(ChronoUnit.SECONDS).toString()); s += "|" + parsed.equals(dt) + pd.equals(d) + pt.toSecondOfDay() + "|" + d.compareTo(d2) + d.isBefore(d2) + dt.truncatedTo(ChronoUnit.HOURS).toString();
  const ym = YearMonth.from(d), z = ZonedDateTime.of(dt, ZoneOffset.ofHoursMinutes(i % 25 - 12, 0)), ins = z.toInstant(); s += "|" + ym.plusMonths(i % 40).toString() + ym.lengthOfMonth() + Year.isLeap(d.year()) + Month.of(1 + i % 12).plus(5).toString() + "|" + z.toString() + "|" + ins.epochSecond() + "|" + ins.plusSeconds(86400 * 3 + 7).toString() + "|" + z.withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime().toString() + "|" + Instant.ofEpochMilli(ins.toEpochMilli() - 1234567).atZone(ZoneOffset.ofHours(5)).hour();
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
