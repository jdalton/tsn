// cron-parser: parse cron expressions (ranges, steps, lists, names, L / # / ? modifiers, predefined aliases) and walk
// their next / previous occurrences from fixed start dates in fixed time zones.
import { CronExpressionParser, CronFileParser } from "cron-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const exprs = ["*/5 * * * *", "0 0 * * *", "15 2,14 * * 1-5", "0 9-17/2 * * MON-FRI", "30 4 1,15 * *", "0 0 L * *", "0 12 * * 5L", "0 8 * * 1#2", "*/15 9-17 * JAN,JUL *", "5 4 * * SUN", "0 0 29 2 *", "23 0-20/2 * * *", "0 0,12 1 */2 *", "*/10 * * * * *", "0 30 9 ? * 2-6", "@weekly", "@daily", "@hourly", "@monthly", "@yearly", "0 22 * * 1-5", "0 0 1-7 * 1", "59 23 31 12 *", "60 * * * *", "* * * 13 *", "bad"], zones = ["UTC", "America/New_York", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney"];
let h = 290, acc = 0, errs = 0;
for (let i = 0; i < 520; i++) {
  const e = exprs[i % exprs.length], tz = zones[i % zones.length], start = new Date(Date.UTC(2021 + rnd(5), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60))); let s = e + "@" + tz + ":";
  try { const it = CronExpressionParser.parse(e, { currentDate: start, tz, endDate: new Date(start.getTime() + 86400000 * 400), strict: false }); for (let k = 0; k < 5; k++) s += it.next().toISOString() + ","; it.reset(start); for (let k = 0; k < 3; k++) s += it.prev().toDate().getTime() + ","; s += it.take(3).map((d: any) => d.toISOString()).join(";") + ":" + it.stringify() + ":" + it.fields.hour.values.length + ":" + it.fields.dayOfWeek.values.length + ":" + it.includesDate(start) + ":" + it.hasNext(); } catch (err: any) { errs++; s += "E" + String(err.message).slice(0, 70); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "errors", errs, "hash", h);
