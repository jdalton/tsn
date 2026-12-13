// moment-timezone + chrono-node: convert generated instants between zones (DST transitions, offsets, abbreviations, zone-aware
// parsing and arithmetic) and parse generated natural-language date phrases against a fixed reference instant (the calendar
// fields of the results are compared, which do not depend on the machine's zone between UTC-11 and UTC+12).
import momentNs from "moment-timezone";
import * as chrono from "chrono-node";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const moment: any = (momentNs as any).default ?? momentNs;
const zones = ["America/New_York", "Europe/London", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney", "America/Los_Angeles", "Asia/Kolkata", "America/Sao_Paulo", "Africa/Cairo", "Pacific/Auckland", "Asia/Kathmandu", "UTC"];
const phrases = [() => "tomorrow at " + (1 + rnd(12)) + (rnd(2) ? "pm" : "am"), () => "next " + ["monday", "friday", "week", "month"][rnd(4)], () => (1 + rnd(28)) + " " + ["Jan", "March", "aug", "December"][rnd(4)] + " " + (2015 + rnd(15)), () => rnd(20) + " days ago", () => "in " + (1 + rnd(9)) + " " + ["days", "weeks", "months", "years"][rnd(4)], () => "the meeting is on " + (1 + rnd(12)) + "/" + (1 + rnd(28)) + "/" + (2018 + rnd(9)) + " from " + (1 + rnd(11)) + ":30 to " + (1 + rnd(11)) + ":45 pm", () => "last " + ["month", "tuesday", "year"][rnd(3)] + " " + word(), () => (2019 + rnd(6)) + "-0" + (1 + rnd(9)) + "-1" + rnd(10) + "T1" + rnd(10) + ":2" + rnd(10) + ":00+0" + rnd(10) + ":00", () => "Sat, " + (1 + rnd(28)) + " Aug " + (2000 + rnd(30)) + " 10:" + (10 + rnd(50)) + " EST", () => word() + " " + word() + " on the " + (1 + rnd(28)) + "th of " + ["June", "October"][rnd(2)] + " at noon " + word(), () => "from " + ["May", "June"][rnd(2)] + " " + (1 + rnd(9)) + " - " + (10 + rnd(19)) + ", " + (2020 + rnd(5)), () => "deadline: end of " + ["day", "this month", "next week"][rnd(3)]];
let h = 175, acc = 0, found = 0;
const ref = new Date(Date.UTC(2024, 4, 15, 11, 0, 0)), base = 946684800000;
for (let i = 0; i < 16000; i++) {
  const ts = base + rnd(900000) * 1000000 + rnd(1000000), z1 = zones[i % zones.length], z2 = zones[(i * 7 + 3) % zones.length];
  const m = moment.tz(ts, z1), c = m.clone().tz(z2), s = m.clone().startOf("day"), e = m.clone().add(1 + rnd(5), "months").endOf("month");
  acc += m.utcOffset() + (m.isDST() ? 1 : 0) + c.hours() + e.date() + s.diff(m, "minutes");
  let t = m.format("YYYY-MM-DD HH:mm:ss Z z") + c.format("ddd, D MMM YYYY h:mm A ZZ") + e.format("x") + s.toISOString();
  if (i % 5 == 0) { const p = moment.tz(m.format("YYYY-MM-DD HH:mm"), "YYYY-MM-DD HH:mm", z2), zn = moment.tz.zone(z1); t += p.valueOf() + ":" + zn.utcOffset(ts) + zn.abbr(ts) + ":" + moment.tz(String(2000 + i % 30) + "-03-" + (10 + i % 20) + " 02:30", z1).format(); }
  h = hash(h, t);
  if (i % 8 == 0) { const text = phrases[rnd(phrases.length)](), rs = chrono.parse(text, ref, { forwardDate: i % 16 == 0 }); found += rs.length; for (const r of rs) { h = hash(h, r.text + "|" + r.start.get("year") + "-" + r.start.get("month") + "-" + r.start.get("day") + "|" + (r.end ? r.end.get("month") + "-" + r.end.get("day") + " " + r.end.get("hour") + ":" + r.end.get("minute") : "") + "|" + r.index + "|" + r.start.isCertain("year") + r.start.isCertain("hour") + (r.start.isCertain("hour") ? r.start.get("hour") : "")); } if (i % 80 == 0) { const d = chrono.en.GB.parseDate(text, ref), st = chrono.strict.parse(text, ref); acc += (d ? 1 : 0) + st.length; } }
}
console.log("found", found, "acc", acc, "hash", h);
