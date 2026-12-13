// tsn-env: TZ=Asia/Shanghai
// Intl.DateTimeFormat's timeStyle: "short" (pi's formatTime default) and a few common options, compared byte-by-byte with Node 24 under TZ=Asia/Shanghai
const TIME: Intl.DateTimeFormatOptions = { timeStyle: "short" };
const ts = [0, 1700000000000, 1735689599999, 1719792000000, -1, 951782400000, 4102444800000, 1710054000000, 1730613600000];
const fmts: Intl.DateTimeFormatOptions[] = [
  TIME,
  { timeStyle: "medium" },
  { dateStyle: "short", timeStyle: "short" },
  { dateStyle: "medium" },
  { hour: "2-digit", minute: "2-digit" },
  { hour: "numeric", minute: "2-digit", hour12: false },
  { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
  { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  { timeStyle: "short", timeZone: "UTC" },
  { timeStyle: "short", timeZone: "America/New_York" },
];
for (const o of fmts) {
  const f = new Intl.DateTimeFormat(undefined, o);
  console.log(ts.map((t) => f.format(new Date(t))).join(" | "));
}
const f = new Intl.DateTimeFormat(undefined, TIME);
console.log(f.format(new Date("2024-03-10T06:30:00Z")), f.format(Date.UTC(2024, 10, 3, 5, 59)));
console.log(JSON.stringify(f.formatToParts(new Date(1700000000000))));
console.log(new Intl.DateTimeFormat().resolvedOptions().locale, new Intl.DateTimeFormat().resolvedOptions().timeZone);
console.log(Intl.DateTimeFormat().resolvedOptions().locale);
