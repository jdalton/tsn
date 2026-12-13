// timezone-support: its own IANA data: UTC instants converted to zoned times and back across DST changes, offsets,
// and the list of zones and links.
import { findTimeZone, getZonedTime, convertTimeToDate, getUTCOffset, listTimeZones, getUnixTime } from "timezone-support";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const zones = listTimeZones();
console.log("zones", zones.length, zones.slice(0, 5).join(","));
const picked = ["Europe/Berlin", "America/New_York", "Asia/Kolkata", "Australia/Lord_Howe", "America/Sao_Paulo", "Pacific/Chatham", "Africa/Casablanca", "Asia/Tehran", "Europe/London", "America/Santiago"];
for (let i = 0; i < 20; i++) picked.push(zones[rnd(zones.length)]);
const tzs = picked.map((z) => findTimeZone(z));
let h = 37, same = 0;
for (let i = 0; i < 200000; i++) {
  const tz = tzs[rnd(tzs.length)];
  const ms = Date.UTC(1975 + rnd(55), rnd(12), 1 + rnd(28), rnd(24), rnd(60));
  const z = getZonedTime(ms, tz) as any;
  const back = convertTimeToDate({ year: z.year, month: z.month, day: z.day, hours: z.hours, minutes: z.minutes, seconds: 0 } as any, tz);
  if (back.getTime() == ms - (ms % 60000)) same++;
  const off = getUTCOffset(new Date(ms), tz);
  h = hash(h, z.year + "-" + z.month + "-" + z.day + " " + z.hours + ":" + z.minutes + " " + z.zone.abbreviation + " " + z.zone.offset + " " + off.offset);
  if (i % 20000 == 0) console.log(tz.name, new Date(ms).toISOString(), JSON.stringify(z), getUnixTime(z));
}
console.log("same", same, "hash", h);
