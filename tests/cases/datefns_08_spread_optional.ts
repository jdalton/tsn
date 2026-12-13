// date-fns startOfISOWeek: `{ ...options, weekStartsOn: 1 }`, where options is an optional parameter (possibly undefined)
interface WeekOptions {
  weekStartsOn?: number;
  firstWeekContainsDate?: number;
  label?: string;
}
function startOfWeek(day: number, options?: WeekOptions): string {
  const ws = options?.weekStartsOn ?? 0;
  const fw = options?.firstWeekContainsDate ?? 1;
  return `${day - ws}/${fw}/${options?.label ?? "-"}`;
}
function startOfISOWeek(day: number, options?: WeekOptions): string {
  return startOfWeek(day, { ...options, weekStartsOn: 1 });
}
function overriding(options?: WeekOptions): WeekOptions {
  return { label: "base", weekStartsOn: 5, ...options };
}
console.log(startOfISOWeek(10));
console.log(startOfISOWeek(10, { weekStartsOn: 3, firstWeekContainsDate: 4 }));
console.log(startOfISOWeek(10, { label: "x" }));
const show = (o: WeekOptions) => console.log(o.label, o.weekStartsOn, o.firstWeekContainsDate);
show(overriding());
show(overriding({ weekStartsOn: 2 }));
show(overriding({ firstWeekContainsDate: 7, label: "z" }));
