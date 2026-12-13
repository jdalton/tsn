// rrule: build generated recurrence rules (frequencies, intervals, byweekday / bymonthday / bysetpos / byhour, counts and
// until), expand them between UTC dates, convert to and from RFC 5545 strings, and combine rules in sets with exclusions.
// Previously ~8x Node; optimized to ~1.8x Node.
import rr from "rrule";
const { RRule, RRuleSet, rrulestr } = rr;

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const freqs = [RRule.YEARLY, RRule.MONTHLY, RRule.WEEKLY, RRule.DAILY, RRule.HOURLY];
const days = [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA, RRule.SU];
function date(y: number): Date { return new Date(Date.UTC(y + rnd(3), rnd(12), 1 + rnd(28), rnd(24), rnd(4) * 15, 0)); }
function rule(): any {
  const o: any = { freq: freqs[rnd(freqs.length)], interval: 1 + rnd(4), dtstart: date(2020), wkst: days[rnd(7)] };
  if (rnd(2) == 0) o.count = 5 + rnd(40); else o.until = date(2024);
  switch (rnd(6)) {
    case 0: o.byweekday = [days[rnd(7)], days[rnd(7)]]; break;
    case 1: o.bymonthday = [1 + rnd(28), -1]; break;
    case 2: o.byweekday = [days[rnd(5)].nth(1 + rnd(3)), RRule.FR.nth(-1)]; if (o.freq > RRule.MONTHLY) o.freq = RRule.MONTHLY; break;
    case 3: o.bymonth = [1 + rnd(12), 1 + rnd(12)]; break;
    case 4: o.byweekday = [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR]; o.bysetpos = [1, -1]; if (o.freq > RRule.MONTHLY) o.freq = RRule.MONTHLY; break;
    default: if (o.freq >= RRule.DAILY) { o.freq = RRule.DAILY; o.byhour = [9, 13, 17]; o.byminute = [0, 30]; }
  }
  return new RRule(o);
}
let h = 81, total = 0, bytes = 0;
for (let i = 0; i < 100; i++) {
  const r = rule(), s = r.toString(); bytes += s.length; h = hash(h, s);
  const all = r.all((_d: Date, n: number) => n < 60); total += all.length;
  for (let k = 0; k < all.length; k += 7) h = hash(h, all[k].toISOString());
  const a = date(2021), b = new Date(a.getTime() + 86400000 * (30 + rnd(300)));
  const win = r.between(a, b, true, (_d: Date, n: number) => n < 40); total += win.length;
  const nx = r.after(a), pv = r.before(b); h = hash(h, (nx ? nx.toISOString() : "-") + (pv ? pv.toISOString() : "-") + win.length);
  const back = rrulestr(s); h = hash(h, String(back.all((_d: Date, n: number) => n < 10).length));
  if (i % 4 == 0) { const set = new RRuleSet(); set.rrule(r); set.rrule(rule()); if (all.length > 2) { set.exdate(all[1]); set.rdate(new Date(all[0].getTime() + 3600000)); } set.exrule(new RRule({ freq: RRule.WEEKLY, byweekday: [RRule.SU], dtstart: r.options.dtstart, count: 30 })); const xs = set.all((_d: Date, n: number) => n < 50); total += xs.length; h = hash(h, set.valueOf().join("|") + (xs.length ? xs[xs.length - 1].toISOString() : "")); }
  if (i % 3 == 0) h = hash(h, r.toText());
}
console.log("total", total, "bytes", bytes, "hash", h, RRule.fromText("every 2 weeks on Monday, Wednesday for 10 times").all().length);
