// Assigning a class's locale field does not prevent copying an options object with a locale field into an options object with fewer fields (date-fns's getWeek → startOfWeek)
class Fmt {
  locale = "en-US";
}
const f = new Fmt();
f.locale = "en";

interface Loc { code: string }
interface WeekOpts { locale?: Loc; weekStartsOn?: number }
interface GetWeekOpts { locale?: Loc; weekStartsOn?: number; firstWeekContainsDate?: number }

function startOfWeek(n: number, o?: WeekOpts): number {
  return n + (o?.weekStartsOn ?? 0) + (o?.locale ? o.locale.code.length : 0);
}
function getWeek(n: number, o?: GetWeekOpts): number {
  return startOfWeek(n, o) * 10 + (o?.firstWeekContainsDate ?? 1);
}
console.log(f.locale, getWeek(1), getWeek(1, { weekStartsOn: 2, firstWeekContainsDate: 4, locale: { code: "en-US" } }));
