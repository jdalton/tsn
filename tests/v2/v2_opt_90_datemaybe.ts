// Date.prototype natives behind a plain-Date test (IPred::DateMaybe): receivers typed by a generic bounded by Date
// (the solve does not know them), Date subclasses, Dates with own methods, objects that only look like Dates.
function ymd<T extends Date>(d: T): string {
  return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate() + " " + d.getUTCHours() + ":" + d.getUTCMinutes() + " " + d.getUTCDay();
}
function shift<T extends Date>(d: T, days: number): T {
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}
const base = new Date(Date.UTC(2024, 1, 28, 13, 45));
console.log(ymd(base), ymd(shift(new Date(base.getTime()), 2)), base.getTime(), shift(new Date(base), 1).getUTCMonth());
class MyDate extends Date {
  getUTCFullYear() {
    return 1;
  }
}
const own: any = new Date(0);
own.getUTCMonth = () => 99;
const fake: any = { getUTCFullYear: () => "fy", getUTCMonth: () => 0, getUTCDate: () => "d", getUTCHours: () => 0, getUTCMinutes: () => 0, getUTCDay: () => 0 };
console.log(ymd(new MyDate(0)), ymd(own), ymd(fake));
const proxied: any = Object.create(Date.prototype);
try {
  ymd(proxied);
} catch (e) {
  console.log((e as Error).constructor.name);
}
const swapped: any = new Date(0);
Object.setPrototypeOf(swapped, { getUTCFullYear: () => "swapped", getUTCMonth: () => 0, getUTCDate: () => 0, getUTCHours: () => 0, getUTCMinutes: () => 0, getUTCDay: () => 0 });
console.log(ymd(swapped));
const invalid = new Date(NaN);
console.log(ymd(invalid), invalid.getTime(), shift(new Date(NaN), 1).getTime());
// arguments that are not numbers
const d2 = new Date(0);
d2.setUTCHours("5" as any, { valueOf: () => 30 } as any);
console.log(d2.getUTCHours(), d2.getUTCMinutes(), d2.getTimezoneOffset() === new Date(0).getTimezoneOffset());
