// tsn-env: TZ=Australia/Lord_Howe
// Timezone fixed to Australia/Lord_Howe: construction, get/set, various toString, Date.parse/UTC all byte-for-byte identical to Node
const ds: Date[] = [
  new Date(0), new Date(Date.UTC(2024, 1, 29, 13, 45, 7, 123)), new Date(2021, 2, 14, 2, 30), new Date(2021, 10, 7, 1, 30),
  new Date(1969, 11, 31, 23, 59, 59, 999), new Date(1900, 0, 1), new Date(-1, 0, 1), new Date(275760, 8, 13), new Date(10000, 0, 1),
  new Date(99, 5, 5), new Date(2020, 13, 40, 25, 61, 61, 1001), new Date("2024-03-10T12:00:00"), new Date("2024-03-10"),
  new Date("2024-07-04T10:20:30+05:30"), new Date("Tue Mar 05 2024 10:00:00 GMT-0800"), new Date("Wed, 21 Oct 2015 07:28:00 GMT"),
  new Date("March 7, 2021"), new Date("2021/03/07 13:00"), new Date("7 Mar 2021 13:00 UTC"), new Date(NaN), new Date("x"),
  new Date(1e12), new Date(-1e12), new Date(8.64e15), new Date(-8.64e15),
];
for (const d of ds) {
  console.log(d.getTime(), String(d));
  if (isNaN(d.getTime())) { console.log(d.toString(), d.toDateString(), d.toTimeString(), d.toUTCString(), d.toLocaleString(), d.getFullYear(), d.getTimezoneOffset()); continue; }
  console.log(d.toISOString(), d.toJSON(), d.toUTCString());
  console.log(d.toDateString(), "|", d.toTimeString());
  console.log(d.toLocaleString(), "|", d.toLocaleDateString(), "|", d.toLocaleTimeString());
  console.log(d.getFullYear(), d.getMonth(), d.getDate(), d.getDay(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(), d.getTimezoneOffset());
  console.log(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCDay(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
}
const d = new Date(2024, 0, 31, 12);
console.log(d.setMonth(1), d.getDate(), d.setDate(0), d.setHours(48), d.setMinutes(-1), d.setSeconds(3600), d.setMilliseconds(-1));
console.log(d.setFullYear(2023, 1, 29), d.setUTCFullYear(2022), d.setUTCMonth(11, 31), d.setUTCHours(23, 59, 59, 999), d.setUTCDate(1));
console.log(d.setHours(1, 2), d.setHours(1, 2, 3), d.setHours(1, 2, 3, 4), d.setMinutes(5, 6), d.setMinutes(5, 6, 7), d.setSeconds(8, 9));
console.log(d.setUTCMinutes(5, 6), d.setUTCSeconds(1, 2), d.setMonth(3, 4), d.setTime(5), d.setTime(NaN), d.setHours(1), d.getHours());
const e = new Date(NaN); console.log(e.setFullYear(2020), e.toISOString());
console.log(Date.UTC(2020), Date.UTC(2020, 1), Date.UTC(99, 0), Date.UTC(2020, 0, 1, 1, 1, 1, 1), Date.UTC(NaN));
console.log(Date.parse("2020-01-01"), Date.parse("2020-01-01T00:00"), Date.parse("2020"), Date.parse("2020-06"), Date.parse("Thu, 01 Jan 1970 00:00:00 GMT"), Date.parse("bad"), Date.parse(""));
console.log(Date.parse("2020-01-01T00:00:00.123456Z"), Date.parse("+002020-01-01T00:00:00Z"), Date.parse("-000001-01-01T00:00:00Z"), Date.parse("2020-02-30"), Date.parse("2020-01-01T24:00:00Z"));
console.log(Date.parse("Jan 1 2020 10:00 PM"), Date.parse("1/2/2020"), Date.parse("2020-1-2"), Date.parse("Sat, 01-Jan-2000 08:00:00 GMT"), Date.parse("12:00 2020-01-01"));
console.log(new Date(2020, 0) .getTime(), new Date(new Date(5)).getTime(), new Date("2020-01-01T00:00:00.000+00:00").getTime());
console.log(JSON.stringify({ a: new Date(5) }), `${new Date(0)}`, new Date(0) < new Date(1), +new Date(7), new Date(3).valueOf());
console.log(Intl.DateTimeFormat().resolvedOptions().timeZone);
