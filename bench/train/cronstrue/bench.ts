// strftime + fecha + date-and-time + cronstrue: format generated dates with strftime patterns, fecha and date-and-time masks
// (local dates built from fields at hours no zone skips, UTC instants where the library takes a zone), parse the strings back,
// add / subtract units, and describe generated cron expressions in words.
import strftimePkg from "strftime";
import fecha from "fecha";
import { format as dtFormat, parse as dtParse, addDays, addMonths, addHours, subtract, isLeapYear, isValid as dtValid, compile } from "date-and-time";
import cronstrue from "cronstrue";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const strftime: any = (strftimePkg as any).utc ? strftimePkg : (strftimePkg as any).default;
const sfm = ["%Y-%m-%d %H:%M:%S", "%a, %d %b %Y %T", "%A %B %e, %Y %l:%M %p", "%j %U %w %y %C", "%D %R %u", "%F %L %H", "%-d/%-m/%y %I%P", "%v %h %k"], fm = ["YYYY-MM-DD HH:mm:ss.SSS", "dddd MMMM Do, YYYY", "D/M/YY h:mm A", "ddd MMM DD YYYY", "YYYY-MM-DDTHH:mm:ss", "mediumDate", "HH:mm:ss a", "YYYY [year] MM"], dm = ["YYYY/MM/DD HH:mm:ss", "ddd, MMM DD YYYY", "hh:mm A [GMT]Z", "YYYY-MM-DD[T]HH:mm:ss.SSS", "D MMMM YYYY", "dddd h:mm:ss.SS a"];
const cm = compile("YYYY-MM-DD HH:mm:ss");
function cron(): string { const f = (max: number, min = 0) => { switch (rnd(6)) { case 0: return "*"; case 1: return "*/" + (2 + rnd(5)); case 2: return (min + rnd(max - min)) + "-" + (min + rnd(max - min) + 1); case 3: return (min + rnd(max - min)) + "," + (min + rnd(max - min)); default: return String(min + rnd(max - min)); } };
  return (rnd(4) == 0 ? f(59) + " " : "") + f(59) + " " + f(23) + " " + (rnd(3) == 0 ? ["L", "15W", "1,15", "?"][rnd(4)] : f(28, 1)) + " " + (rnd(3) == 0 ? ["JAN", "MAR-JUN", "*/3"][rnd(3)] : f(12, 1)) + " " + (rnd(2) ? ["MON-FRI", "SUN", "1#2", "5L", "*", "0,6"][rnd(6)] : f(6)); }
let h = 160, bytes = 0, ok = 0, bad = 0;
for (let i = 0; i < 20000; i++) {
  const y = 1990 + rnd(50), mo = rnd(12), dy = 1 + rnd(28), hr = 4 + rnd(20), mi = rnd(60), sc = rnd(60), ms = rnd(1000), d = new Date(Date.UTC(y, mo, dy, hr, mi, sc, ms)), ld = new Date(y, mo, dy, hr, mi, sc, ms);
  const a = strftime(sfm[i % sfm.length], ld) + "|" + strftime(sfm[(i + 3) % sfm.length], ld);
  const b = fecha.format(ld, fm[i % fm.length]), fs = fecha.format(ld, "YYYY-MM-DD HH:mm:ss"), back = fecha.parse(fs, "YYYY-MM-DD HH:mm:ss"); if (back && fecha.format(back, "YYYY-MM-DD HH:mm:ss") === fs) ok++;
  const c = dtFormat(d, dm[i % dm.length].includes("Z") ? "hh:mm A" : dm[i % dm.length], { timeZone: "UTC" } as any), s2 = dtFormat(d, cm, { timeZone: "UTC" } as any), p2 = dtParse(s2, cm, { timeZone: "UTC" } as any); if (p2.getTime() === d.getTime() - d.getUTCMilliseconds()) ok++;
  const e = addMonths(addDays(d, rnd(60) - 30, "UTC" as any), rnd(14) - 7, "UTC" as any), g = addHours(e, rnd(100)), df = subtract(g, d);
  const s = a + "|" + b + "|" + c + "|" + e.toISOString() + "|" + Math.round(df.toHours().value) + "|" + isLeapYear(d.getUTCFullYear()) + dtValid("2021-02-" + (27 + (i % 4)), "YYYY-MM-DD");
  bytes += s.length; if (i % 3 == 0) h = hash(h, s);
  if (i % 4 == 0) { const cr = cron(); try { const t = cronstrue.toString(cr, { use24HourTimeFormat: i % 8 == 0, verbose: i % 12 == 0, dayOfWeekStartIndexZero: true }); bytes += t.length; h = hash(h, t); } catch (x: any) { bad++; h = hash(h, String(x).slice(0, 30)); } }
}
console.log("bytes", bytes, "ok", ok, "bad", bad, "hash", h);
