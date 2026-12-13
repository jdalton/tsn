// Intl.DateTimeFormat with the -u-hc- / -u-ca- locale keywords and the iso8601 calendar (temporal-polyfill reads time zone
// offsets through new Intl.DateTimeFormat("en-u-hc-h23", { calendar: "iso8601", era: "short", ... }).formatToParts; it was
// refused): y-MM-dd dates, an era with empty text, the keywords kept in the resolved locale only when the options agree
const t = Date.UTC(2024, 2, 5, 14, 7, 9, 45);
const show = (f: Intl.DateTimeFormat, x: number): string => JSON.stringify(f.format(x)) + " " + f.formatToParts(x).map((p) => (p.type === "literal" ? p.value : "{" + p.type + "=" + p.value + "}")).join("");
for (const tz of ["UTC", "America/New_York", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney", "Asia/Kolkata"]) {
  const f = new Intl.DateTimeFormat("en-u-hc-h23", { calendar: "iso8601", timeZone: tz, era: "short", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  console.log(JSON.stringify(f.resolvedOptions()));
  for (const ms of [0, t, 1e12, -62198755200000, -1e14, 8.64e15, -8.64e15]) console.log(show(f, ms));
}
const combos: Intl.DateTimeFormatOptions[] = [{}, { year: "numeric" }, { year: "numeric", month: "numeric" }, { year: "numeric", month: "numeric", day: "numeric" }, { month: "numeric", day: "numeric" },
  { hour: "numeric", minute: "numeric" }, { hour: "numeric", minute: "numeric", second: "numeric" }, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" },
  { era: "short", year: "numeric", month: "numeric", day: "numeric" }, { era: "long", year: "numeric" }, { era: "narrow", month: "numeric", day: "numeric" }, { era: "short", hour: "numeric" },
  { year: "2-digit", month: "numeric", day: "numeric" }, { day: "numeric" }, { month: "numeric" }, { minute: "numeric", second: "numeric" }, { hour: "numeric" },
  { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", fractionalSecondDigits: 3 }, { hour: "numeric", timeZoneName: "short" }];
for (const loc of ["en-u-hc-h23", "en-US-u-hc-h23", "en-u-ca-iso8601", "en-US-u-ca-iso8601-hc-h23", "en-u-hc-h12"]) for (const cal of [undefined, "iso8601"]) for (const o of combos) {
  const f = new Intl.DateTimeFormat(loc, { ...o, calendar: cal, timeZone: "UTC" });
  const r = f.resolvedOptions();
  console.log(loc, cal, JSON.stringify(o), show(f, t), r.locale, r.calendar, r.hourCycle, r.era, r.year, r.month, r.day, r.hour);
}
const cases: [string, Intl.DateTimeFormatOptions][] = [["en-u-hc-h23", { hour: "numeric", hourCycle: "h12" }], ["en-u-hc-h23", { hour: "numeric", hour12: true }], ["en-u-hc-h23", { hour: "numeric", hourCycle: "h23" }],
  ["en-u-hc-h12", { hour: "numeric", hour12: false }], ["en-u-hc-h23", { hour: "numeric", hour12: false }], ["en-u-ca-iso8601", { calendar: "gregory" }], ["en-u-ca-gregory", { calendar: "iso8601" }],
  ["en-u-ca-gregory", {}], ["en-US-u-hc-h23", {}], ["en-u-hc-h23", { dateStyle: "short", timeStyle: "short" }], ["EN-u-HC-H23", { hour: "numeric" }], ["en-u-hc-h23-ca-iso8601", { hour: "numeric" }]];
for (const [l, o] of cases) { const f = new Intl.DateTimeFormat(l, { ...o, timeZone: "UTC" }); const r = f.resolvedOptions(); console.log(l, JSON.stringify(o), JSON.stringify(f.format(t)), r.locale, r.calendar, r.hourCycle); }
console.log(new Date(t).toLocaleString("en-u-hc-h23", { timeZone: "UTC" }), new Date(0).toLocaleTimeString("en-u-hc-h23", { timeZone: "UTC" }), new Date(0).toLocaleDateString("en-u-ca-iso8601", { timeZone: "UTC" }));
