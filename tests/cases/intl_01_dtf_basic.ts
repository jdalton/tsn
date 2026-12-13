// tsn-env: TZ=America/New_York
// Common uses of Intl.DateTimeFormat: dateStyle / timeStyle, the various fields, hour12, formatToParts, resolvedOptions, calling without new
const d = new Date(Date.UTC(2024, 6, 4, 23, 5, 9, 45));
const w = new Date(Date.UTC(2024, 0, 15, 4, 0, 0, 0));
console.log(new Intl.DateTimeFormat().format(d), new Intl.DateTimeFormat("en-US").format(w));
console.log(Intl.DateTimeFormat().resolvedOptions().locale, Intl.DateTimeFormat().resolvedOptions().timeZone, new Intl.DateTimeFormat("en").resolvedOptions().locale);
type Style = "full" | "long" | "medium" | "short" | undefined;
const styles: Style[] = ["full", "long", "medium", "short", undefined];
for (const ds of styles)
  for (const ts of styles) {
    if (ds === undefined && ts === undefined) continue;
    const f = new Intl.DateTimeFormat("en-US", { dateStyle: ds, timeStyle: ts });
    console.log(ds, ts, "|", f.format(d), "|", f.format(w), "|", new Intl.DateTimeFormat("en-US", { dateStyle: ds, timeStyle: ts, hour12: false }).format(w));
  }
const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
console.log(fmt.format(d), "|", fmt.format(w), "|", fmt.format(0));
for (const p of fmt.formatToParts(d)) console.log(p.type, JSON.stringify(p.value), p.value.length);
const r = fmt.resolvedOptions();
console.log(r.locale, r.calendar, r.numberingSystem, r.timeZone, r.hourCycle, r.hour12, r.weekday, r.year, r.month, r.day, r.hour, r.minute, r.second, r.timeZoneName, r.dateStyle);
const r2 = new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false }).resolvedOptions();
console.log(r2.hour, r2.hourCycle, r2.hour12, r2.minute);
const r3 = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).resolvedOptions();
console.log(r3.dateStyle, r3.timeStyle, r3.hourCycle, r3.year, r3.hour);
// Without new; format's argument is a number, a Date, or absent
console.log(Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(d.getTime()), Intl.DateTimeFormat(undefined, { year: "2-digit" }).format(new Date(2031, 5, 1)));
console.log(new Intl.DateTimeFormat("en-US", { year: "numeric" }).format().length === 4);
// Fractional seconds, 24-hour clock, 2-digit
console.log(new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3, hour12: false }).format(d));
console.log(new Intl.DateTimeFormat("en-US", { hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(w), new Intl.DateTimeFormat("en-US", { hourCycle: "h12", hour: "2-digit" }).format(w));
// Error cases behave the same as Node
const tryIt = (f: () => string): void => {
  try {
    console.log(f());
  } catch (e) {
    console.log((e as Error).name, (e as Error).message);
  }
};
tryIt(() => new Intl.DateTimeFormat("en-US", { dateStyle: "short", hour: "numeric" }).format(d));
tryIt(() => new Intl.DateTimeFormat("en-US").format(NaN));
tryIt(() => new Intl.DateTimeFormat("en-US").format(8.64e15 + 1));
tryIt(() => d.toLocaleDateString("en-US", { timeStyle: "short" }));
tryIt(() => d.toLocaleTimeString("en-US", { dateStyle: "short" }));
