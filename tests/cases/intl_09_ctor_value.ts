// tsn-env: TZ=UTC
// A built-in Intl class passed as a constructor value to a generic function (pi's chord/src/surfaces/format.ts `kept`).
function kept<O extends object, F>(made: WeakMap<O, F>, Format: new (locale: string, options: O) => F, locale: string, options: O): F {
  let format = made.get(options);
  if (format === undefined) {
    format = new Format(locale, options);
    made.set(options, format);
  }
  return format;
}
const numbers = new WeakMap<Intl.NumberFormatOptions, Intl.NumberFormat>();
const times = new WeakMap<Intl.DateTimeFormatOptions, Intl.DateTimeFormat>();
const NUMBER: Intl.NumberFormatOptions = {};
const PERCENT: Intl.NumberFormatOptions = { style: "percent", maximumFractionDigits: 1 };
const TIME: Intl.DateTimeFormatOptions = { timeStyle: "short" };
function formatNumber(value: number, options: Intl.NumberFormatOptions = NUMBER): string {
  return kept(numbers, Intl.NumberFormat, "en-US", options).format(value);
}
function formatTime(at: number, options: Intl.DateTimeFormatOptions = TIME): string {
  return kept(times, Intl.DateTimeFormat, "en-US", options).format(new Date(at));
}
console.log(formatNumber(1234.5), formatNumber(0.1234, PERCENT), formatNumber(1e6));
console.log(kept(numbers, Intl.NumberFormat, "en-US", NUMBER) === kept(numbers, Intl.NumberFormat, "en-US", NUMBER));
console.log(formatTime(0), formatTime(1700000000000), formatTime(86399000));
const Ctor: new (locale: string, options: Intl.NumberFormatOptions) => Intl.NumberFormat = Intl.NumberFormat;
console.log(new Ctor("en-US", { minimumFractionDigits: 2 }).format(3));
// A built-in class reached through globalThis is the same class value.
const U: new (s: string) => URL = globalThis.URL;
console.log(new U("http://a.b/c/d?e=1").pathname);
