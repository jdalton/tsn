// dinero.js + croner: money arithmetic (allocation, conversion, rounding, comparison, formatting hooks) on integer
// amounts; cron patterns parsed and their next / previous run times enumerated from fixed start dates in UTC.
import { dinero, add, subtract, multiply, allocate, convert, toDecimal, toSnapshot, greaterThan, equal, isZero, minimum, maximum, normalizeScale, transformScale, toUnits, trimScale, haveSameCurrency, hasSubUnits, up, halfEven, down } from "dinero.js";
import { Cron } from "croner";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const USD = { code: "USD", base: 10, exponent: 2 }, EUR = { code: "EUR", base: 10, exponent: 2 }, JPY = { code: "JPY", base: 10, exponent: 0 }, MGA = { code: "MGA", base: 5, exponent: 1 }, cur = [USD, EUR];
const pats = ["*/5 * * * *", "0 9 * * 1-5", "30 2 1,15 * *", "0 0 29 2 *", "15 10 * * 5L", "0 */6 * JAN,JUL *", "*/15 9-17 * * MON-FRI", "0 0 1 1 *", "5 4 * * SUN", "10 20 3 30 * *", "0 12 L * *", "@weekly", "0 0 13 * 5"];
let h = 255, acc = 0;
for (let i = 0; i < 5200; i++) {
  const c = cur[i % 2], a = dinero({ amount: rnd(1000000), currency: c }), b = dinero({ amount: rnd(50000), currency: c }), d3 = dinero({ amount: rnd(100000), currency: c, scale: 3 });
  const sum = add(a, b), diff = subtract(a, b), mul = multiply(a, { amount: 1 + rnd(2000), scale: 3 }), parts = allocate(sum, [50 + rnd(40), 30, 1 + rnd(20)]), conv = convert(a, c === USD ? EUR : USD, { [c === USD ? "EUR" : "USD"]: { amount: 8900 + rnd(400), scale: 4 } }), [n1, n2] = normalizeScale([a, d3]), yen = convert(a, JPY, { JPY: { amount: 15000 + rnd(900), scale: 2 } });
  let s = toDecimal(sum) + "|" + toDecimal(diff, ({ value, currency }) => currency.code + " " + value) + "|" + JSON.stringify(toSnapshot(mul)) + "|" + parts.map(p => toDecimal(p)).join("+") + "|" + toDecimal(conv) + "|" + toDecimal(transformScale(conv, 2, i % 3 == 0 ? up : i % 3 == 1 ? halfEven : down)) + "|" + greaterThan(a, b) + equal(add(diff, b), a) + isZero(subtract(a, a)) + haveSameCurrency([a, b, conv]) + hasSubUnits(a) + "|" + toDecimal(minimum([a, b, n2])) + "|" + toDecimal(maximum([n1, n2])) + "|" + toUnits(a).join(".") + "|" + toDecimal(trimScale(multiply(d3, 10))) + "|" + toDecimal(transformScale(yen, 0, halfEven)) + "|" + toUnits(dinero({ amount: 3 + rnd(500), currency: MGA })).join("/");
  if (i % 4 == 0) { const p = pats[(i >> 2) % pats.length], start = new Date(Date.UTC(2020 + rnd(8), rnd(12), 1 + rnd(28), rnd(24), rnd(60))), job = new Cron(p, { timezone: "UTC", paused: true }), runs = job.nextRuns(6, start), tz = new Cron(p, { timezone: ["America/New_York", "Europe/Berlin", "Asia/Tokyo"][i % 3], paused: true }).nextRun(start); s += "#" + p + ":" + runs.map(r => r.toISOString().slice(0, 16)).join(",") + ":" + (tz ? tz.toISOString() : "none") + ":" + job.getPattern() + ":" + (job.msToNext(start) ?? -1) + ":" + job.match(runs[0] ?? start); job.stop(); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
