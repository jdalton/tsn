// Date fields (rt/tsn2_date.h): the getters and setters read a small cache of broken-down time values (by time value and
// local / UTC), and the local zone UTC has offset 0 without the offset table. Getters of two dates in turn, many dates
// (entries replaced), setters that change the value between reads, invalid dates, negative years, the epoch's edges, and
// local next to UTC fields of the same value.
const out: string[] = [];
const f = (d: Date) =>
  [d.getFullYear(), d.getMonth(), d.getDate(), d.getDay(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(),
   d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCDay(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(),
   d.getUTCMilliseconds(), d.getTimezoneOffset()].join(",");
const base = Date.UTC(2021, 10, 6, 13, 5, 7, 42);
let h = 0;
for (let i = 0; i < 3000; i++) {
  const a = new Date(base + i * 977_000 + i * 13), b = new Date(base - i * 3_131_000 - i * 7);
  // alternate between the two dates field by field
  const s = [a.getFullYear(), b.getFullYear(), a.getMonth(), b.getMonth(), a.getDate(), b.getDate(), a.getHours(), b.getHours(),
             a.getMinutes(), b.getMinutes(), a.getSeconds(), b.getSeconds(), a.getMilliseconds(), b.getMilliseconds()].join();
  for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 1000000007;
}
out.push(`alternate ${h}`);
const edges = [0, -1, 1, 86399999, 86400000, -86400000, -86400001, 951782400000, 951868799999, 4107542399999, -62198755200000,
  -62198755200001, -8.64e15, 8.64e15, -2208988800000, 1e12 + 0.5];
for (const t of edges) { const d = new Date(t); out.push(`${t} ${f(d)}`); out.push(`again ${f(d)}`); }
// setters between reads: each read after a set sees the new value
const d = new Date(base);
const seq: number[] = [];
for (let i = 0; i < 40; i++) {
  seq.push(d.getDate(), d.getHours());
  d.setDate(d.getDate() + 17);
  seq.push(d.getDate(), d.getMonth());
  d.setHours(d.getHours() + 29, 61, 3);
  seq.push(d.getHours(), d.getMinutes(), d.getFullYear());
  d.setUTCFullYear(d.getUTCFullYear() - 1, 13);
  seq.push(d.getUTCMonth(), d.getMonth(), d.getUTCFullYear());
  d.setMonth(d.getMonth() - 25, 31);
  seq.push(d.getMonth(), d.getDate());
  d.setUTCHours(-5); d.setMilliseconds(1234); d.setUTCDate(0);
  seq.push(d.getTime(), d.getUTCDate(), d.getMilliseconds());
}
out.push(`setters ${seq.join(",")}`);
// invalid dates: getters NaN, setters that cannot revive stay NaN, the year setters revive from +0
const bad = new Date(NaN);
out.push(`invalid ${f(bad)} ${bad.setDate(3)} ${bad.setHours(1)} ${bad.getTime()}`);
out.push(`revive ${bad.setFullYear(2020)} ${f(bad)}`);
const bad2 = new Date(NaN);
out.push(`revive utc ${bad2.setUTCFullYear(1999, 5)} ${f(bad2)}`);
// the same time value as a new object: same fields
const x = new Date(951782400000 + 3600000 * 5), y = new Date(x.getTime());
out.push(`same ${f(x) === f(y)} ${x.getDate()} ${y.getUTCDate()}`);
// many distinct values in a row then back to the first
const first = new Date(base);
const r0 = f(first);
for (let i = 0; i < 100; i++) new Date(base + i * 86400000 * 31).getMonth();
out.push(`back ${r0 === f(first)}`);
// Date.UTC / new Date(y, m, ...) round trips through the local fields
let rt = 0;
for (let i = 0; i < 400; i++) {
  const l = new Date(1990 + (i % 50), i % 12, 1 + (i % 28), i % 24, i % 60, i % 60, i);
  const u = new Date(Date.UTC(l.getFullYear(), l.getMonth(), l.getDate(), l.getHours(), l.getMinutes(), l.getSeconds(), l.getMilliseconds()));
  rt += (l.getTime() - u.getTime()) / 60000 + u.getUTCDate();
}
out.push(`roundtrip ${rt}`);
console.log(out.join("\n"));
