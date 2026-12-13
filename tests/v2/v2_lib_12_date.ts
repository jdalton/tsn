export {};
// construction forms
const a = new Date(1577934245006);
console.log(a.getTime(), a.valueOf(), a.toISOString());
console.log(new Date(0).toISOString(), new Date(-1).toISOString(), new Date(-0).getTime(), 1 / new Date(-0).getTime());
console.log(new Date(NaN).getTime(), new Date(8.64e15).toISOString(), new Date(-8.64e15).toISOString(), new Date(8.64e15 + 1).getTime());
console.log(new Date(1.9).getTime(), new Date(-1.9).getTime(), new Date(Infinity).getTime());
console.log(new Date(a).getTime(), new Date(a) === a, new Date(null as any).getTime(), new Date(undefined as any).getTime());
console.log(new Date(true as any).getTime(), new Date({ valueOf() { return 42; } } as any).getTime(), new Date({ toString() { return "2001-02-03"; }, valueOf: undefined } as any).getTime());
console.log(typeof Date.now() === "number", Date.now() > 1.6e12, new Date().getTime() > 1.6e12, typeof new Date());
const b = new Date(2020, 0, 2, 3, 4, 5, 6);
console.log(b.getFullYear(), b.getMonth(), b.getDate(), b.getDay(), b.getHours(), b.getMinutes(), b.getSeconds(), b.getMilliseconds());
console.log(new Date(2020, 0).getDate(), new Date(99, 11, 31).getFullYear(), new Date(0, 0).getFullYear(), new Date(100, 0).getFullYear());
console.log(new Date(2020, 13, 35).toDateString(), new Date(2020, -1, 0).toDateString(), new Date(2020, 1, 29, 25, 61, 61, 1001).toString());
console.log(new Date(2020, NaN).getTime(), new Date(2020, 0, undefined as any).getTime(), new Date(-0 as any, 0).getFullYear(), new Date(1e6, 0).getTime(), new Date(275760, 8, 13).getTime());

// Date.UTC
console.log(Date.UTC(2020), Date.UTC(2020, 0), Date.UTC(2020, 1, 29, 12, 30, 15, 500), Date.UTC(99, 0), Date.UTC(-1, 0), Date.UTC(275760, 8, 13), Date.UTC(275760, 8, 13, 0, 0, 0, 1));
console.log(Date.UTC(NaN), Date.UTC(2020, 0, 1.9, 1.9), Date.UTC(1970, 0, 1, 0, 0, 0, -1), Date.UTC(-271821, 3, 20), Date.UTC(-271821, 3, 19));
console.log((Date as any).UTC(), Date.UTC(2020, 0, 1, Infinity), Date.UTC(1e6), Date.UTC(1000001));

// parsing: ISO
const iso: string[] = [
  "2020-01-02T03:04:05.006Z", "2020-01-02", "2020-01", "2020", "+002020-01-02T00:00:00Z", "-000001-01-01T00:00:00Z", "-000000-01-01T00:00:00Z",
  "2020-01-02T03:04Z", "2020-01-02T03:04:05+05:30", "2020-01-02T03:04:05-0800", "2020-01-02T24:00:00Z", "2020-01-02T24:00:01Z",
  "2020-13-01", "2020-02-30", "2020-01-02T03:04:05.1234567Z", "2020-01-02T03:04:05.1Z", "2020-01-02T3:04Z", "2020-01-02T03:60Z",
  "2020-01-02T03:04:05+24:00", "2020-01-02t03:04:05z", "+275760-09-13T00:00:00.000Z", "+275760-09-13T00:00:00.001Z", "-271821-04-20T00:00:00Z",
  "2020-01-02T03:04:05Zjunk", "", " ", "x", "2020-1-2", "20200102",
];
for (const s of iso) console.log(JSON.stringify(s), Date.parse(s));
// parsing: legacy formats
const legacy: string[] = [
  "Dec 25, 1995", "December 25, 1995 10:00 PM", "Wed, 21 Oct 2015 07:28:00 GMT", "Thu, 01 Jan 1970 00:00:00 GMT+0100", "12/25/1995",
  "12/25/1995 10:00 PM", "1995/12/25", "25 Dec 1995 13:30 UTC", "Mon Jan 02 2006 15:04:05 GMT-0700 (MST)", "2006-01-02 15:04:05 Z",
  "Jan 2 2006 3:04:05 pm EST", "Jan 2 2006 12:00 am UTC", "Jan 2 2006 13:00 pm UTC", "1/2/49 UTC", "1/2/50 UTC", "1/2/100 UTC",
  "Sat Jan 01 2000 00:00:00 GMT+0000 (Coordinated Universal Time)", "2000-01-01 00:00 +05:30", "2000-01-01T00:00:00 UTC+3",
  "foo 2000", "2000 foo", "Jan 32 2000", "June 2000", "13/01/2000", "1 2 3 4", "Tue, 29 Feb 2000 12:00:00 PDT", "1 January 2000 00:00:00.5 utc",
  "2000/01/01 10:20:30.123 GMT", "(comment) Jan 1 2000 (x(y)) UTC", "Jan 1 2000 10:00 +1", "Jan 1 2000 10:00 -130", "2000 Jan 1 UTC", "  Jan  1  2000  UTC ",
  "Jan 1 2000 24:00 UTC", "Jan 1 2000 24:01 UTC", "Jan-01-2000 UTC", "01-Jan-2000 UTC", "Jan 1, 2000, 10:00:00 AM UTC",
];
for (const s of legacy) console.log(JSON.stringify(s), Date.parse(s));
console.log(new Date("2020-01-02T03:04:05Z").getTime(), new Date("garbage").getTime(), isNaN(new Date("garbage").getTime()));
const local = new Date("2020-06-15T12:30:00");
console.log(local.getHours(), local.getMinutes(), local.getTime() === new Date(2020, 5, 15, 12, 30).getTime());

// extreme and negative years
const ext: number[] = [-62198755200000, -62167219200000, -62135596800000, 253402300799999, 253402300800000, 8.64e15, -8.64e15, -1e15, 1e15];
for (const t of ext) {
  const d = new Date(t);
  console.log(d.toISOString(), d.toUTCString(), d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCDay());
}
console.log(new Date(Date.UTC(-5, 0, 1)).toISOString(), new Date(Date.UTC(10000, 0, 1)).toISOString(), new Date(Date.UTC(0, 0, 1)).toISOString());
const y0 = new Date(0); y0.setUTCFullYear(0); console.log(y0.toISOString(), y0.toUTCString());
const yn = new Date(0); yn.setUTCFullYear(-44, 2, 15); console.log(yn.toISOString(), yn.toUTCString(), yn.getUTCDay());

// UTC getters
const u = new Date(Date.UTC(2021, 11, 31, 23, 59, 58, 999));
console.log(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCDay(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds(), u.getUTCMilliseconds());
const inv = new Date(NaN);
console.log(inv.getFullYear(), inv.getUTCMonth(), inv.getDay(), inv.getTimezoneOffset(), inv.getTime(), inv.toString(), inv.toUTCString(), inv.toDateString(), inv.toTimeString());

// setters with overflow
const s1 = new Date(Date.UTC(2020, 0, 31, 12));
console.log(s1.setUTCMonth(1), s1.toISOString());
console.log(s1.setUTCDate(0), s1.toISOString());
console.log(s1.setUTCDate(400), s1.toISOString());
console.log(s1.setUTCHours(-1), s1.toISOString());
console.log(s1.setUTCHours(25, 61, 61, 1001), s1.toISOString());
console.log(s1.setUTCMinutes(-1, -1, -1), s1.toISOString());
console.log(s1.setUTCSeconds(3600), s1.toISOString());
console.log(s1.setUTCMilliseconds(-86400000), s1.toISOString());
console.log(s1.setUTCFullYear(2019, 13, 1), s1.toISOString());
console.log(s1.setUTCMonth(0, 1.9), s1.toISOString());
console.log(s1.setTime(1e12), s1.toISOString(), s1.setTime(NaN), s1.getTime());
console.log(s1.setUTCHours(1), s1.setUTCDate(1), s1.setUTCMonth(1), s1.getTime());
console.log(s1.setUTCFullYear(2000), s1.toISOString());
const s2 = new Date(NaN);
console.log(s2.setFullYear(2001), s2.getMonth(), s2.getDate(), s2.getHours(), s2.getMinutes());
const s3 = new Date(2020, 0, 31, 10, 20, 30, 400);
console.log(s3.setMonth(1), s3.getMonth(), s3.getDate());
console.log(s3.setDate(0), s3.getMonth(), s3.getDate());
console.log(s3.setHours(48), s3.getDate(), s3.getHours());
console.log(s3.setMinutes(90, 90, 1500), s3.getHours(), s3.getMinutes(), s3.getSeconds(), s3.getMilliseconds());
console.log(s3.setSeconds(-1), s3.getMinutes(), s3.getSeconds());
console.log(s3.setMilliseconds(1e3), s3.getSeconds(), s3.getMilliseconds());
console.log(s3.setFullYear(2021, 1, 29), s3.getMonth(), s3.getDate());
console.log((s3 as any).setHours(), s3.getTime());
const s4 = new Date(2020, 5, 1);
console.log(s4.setDate(Infinity), s4.setFullYear(2020), s4.setDate(1e9), s4.setFullYear(2020, 0, 1));

// string forms
const f = new Date(2020, 0, 2, 3, 4, 5, 6);
console.log(f.toString());
console.log(f.toDateString(), "|", f.toTimeString());
console.log(f.toUTCString(), "|", f.toISOString(), "|", f.toJSON());
console.log(new Date(2020, 6, 4, 15, 0).toString(), new Date(-1e14).toString(), new Date(1e14).toString());
console.log(new Date(Date.UTC(1, 0, 1)).toUTCString(), new Date(Date.UTC(-1, 0, 1)).toUTCString(), new Date(Date.UTC(-1, 0, 1)).toISOString());
console.log(String(f) === f.toString(), String(inv), f.getTimezoneOffset(), new Date(2020, 6, 1).getTimezoneOffset(), typeof f.getTimezoneOffset());
console.log(f.toLocaleString(), "|", f.toLocaleDateString(), "|", f.toLocaleTimeString(), "|", new Date(2020, 0, 2, 15, 4, 5).toLocaleTimeString(), "|", inv.toLocaleString());
console.log(new Date(2020, 0, 2, 0, 0).toLocaleTimeString(), new Date(2020, 0, 2, 12, 0).toLocaleTimeString(), new Date(Date.UTC(-5, 0, 1)).toLocaleDateString().length > 0);
console.log((f as any).toGMTString() === f.toUTCString(), (f as any).getYear(), (new Date(0) as any).setYear(95), (new Date(0) as any).getYear());

// JSON
console.log(JSON.stringify(a), JSON.stringify(inv), JSON.stringify({ when: a, bad: inv, list: [a, new Date(0)] }));
console.log(JSON.stringify([new Date(Date.UTC(-1, 0, 1)), new Date(8.64e15)]), inv.toJSON(), JSON.stringify({ d: new Date(0) }, null, 2));
console.log(Date.prototype.toJSON.call({ toISOString() { return "custom"; } } as any), Date.prototype.toJSON.call({ valueOf() { return NaN; }, toISOString() { return "x"; } } as any));

// console.log
console.log(a);
console.log(inv);
console.log([a, inv, new Date(-1e15)]);
console.log({ when: a, bad: inv, nested: { d: new Date(0) } });
console.log("x", a, 1);

// comparisons
const c1 = new Date(2020, 0, 1), c2 = new Date(2020, 0, 2), c3 = new Date(c1.getTime());
console.log(c1.getTime() < c2.getTime(), c1.getTime() === c3.getTime(), c1 === c3, c2.getTime() - c1.getTime(), +c1 === c1.getTime(), (c2 as any) - (c1 as any));
console.log(c1 < c2, c2 > c1, c1 <= c3, Number(c1) === c1.getTime(), Math.max(c1 as any, c2 as any) === c2.getTime());
const sorted = [c2, c1, new Date(0)].sort((x, y) => x.getTime() - y.getTime());
console.log(sorted.map((d) => d.getTime()));
console.log(Object.prototype.hasOwnProperty.call(Date.prototype, "getTime"), Date.prototype.constructor === Date, a instanceof Date, typeof Date, Date.name);
console.log(Date.parse(a.toString()) === Math.floor(a.getTime() / 1000) * 1000, Date.parse(a.toUTCString()), Date.parse(a.toISOString()) === a.getTime());

// default hint is string for Date (+ and ==), [object Date]
const dh = new Date(Date.UTC(2020, 0, 2, 3, 4, 5, 6));
console.log(typeof (dh + ""), (dh + "") === dh.toString(), (dh as any) == dh.toString(), Object.prototype.toString.call(dh), dh.getTime() - 1);
