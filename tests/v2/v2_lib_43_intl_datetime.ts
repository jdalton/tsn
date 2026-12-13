export {};
// Intl.DateTimeFormat and Date.prototype.toLocale*String with locales / options (en-US patterns; named time zones)
const d = new Date(Date.UTC(2026, 11, 7, 20, 5, 9, 45));
const w = new Date(Date.UTC(1999, 0, 3, 7, 0, 0));
const tz = { timeZone: "UTC" } as const;
console.log(new Intl.DateTimeFormat("en-US", tz).format(d), Intl.DateTimeFormat("en", { ...tz, month: "long", year: "numeric" }).format(w));
for (const ds of ["full", "long", "medium", "short", undefined] as const) {
  for (const ts of ["full", "long", "medium", "short", undefined] as const) {
    if (!ds && !ts) continue;
    const f = new Intl.DateTimeFormat("en-US", { dateStyle: ds, timeStyle: ts, timeZone: "America/New_York" });
    console.log(ds, ts, "|", f.format(d), "|", f.format(w), "|", new Intl.DateTimeFormat("en-US", { dateStyle: ds, timeStyle: ts, hour12: false, timeZone: "Asia/Tokyo" }).format(w));
  }
}
const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short", timeZone: "Europe/London" });
console.log(fmt.format(d), fmt.format(new Date(Date.UTC(2026, 6, 1, 12))), JSON.stringify(fmt.resolvedOptions()));
console.log(JSON.stringify(fmt.formatToParts(d)));
console.log(new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3, hour12: false, timeZone: "UTC" }).format(d));
console.log(new Intl.DateTimeFormat("en-US", { hourCycle: "h23", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(w), JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "asia/calcutta" }).resolvedOptions()));
console.log(d.toLocaleString("en-US", tz), "|", d.toLocaleDateString("en-US", { ...tz, weekday: "long", year: "numeric", month: "long", day: "numeric" }), "|", d.toLocaleTimeString("en-US", { ...tz, hour: "2-digit", minute: "2-digit" }));
console.log(d.toLocaleDateString("en", { ...tz, month: "short", day: "numeric" }), d.toLocaleTimeString(undefined, { ...tz, hour12: false }), d.toLocaleString("en-US", { timeZone: "America/Los_Angeles", timeZoneName: "short" }));
console.log(new Date(NaN).toLocaleString("en-US", { timeZone: "Nowhere/Land" }), typeof Intl.DateTimeFormat.prototype.formatToParts, new Intl.DateTimeFormat() instanceof Intl.DateTimeFormat);
function tryIt(f: () => unknown): void {
  try { console.log(JSON.stringify(f())); } catch (e) { console.log((e as Error).name + ": " + (e as Error).message); }
}
tryIt(() => new Intl.DateTimeFormat("en-US", { dateStyle: "short", hour: "numeric" }).format(d));
tryIt(() => new Intl.DateTimeFormat("en-US").format(NaN));
tryIt(() => new Intl.DateTimeFormat("en-US").format(8.64e15 + 1));
tryIt(() => d.toLocaleDateString("en-US", { timeStyle: "short" }));
tryIt(() => d.toLocaleTimeString("en-US", { dateStyle: "short" }));
tryIt(() => new Intl.DateTimeFormat("en-US", { month: "tiny" } as any));
tryIt(() => new Intl.DateTimeFormat("en-US", { fractionalSecondDigits: 4 } as any));
