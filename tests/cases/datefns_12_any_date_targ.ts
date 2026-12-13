// date-fns addDays("…" as any, 1).toISOString(): when the type argument infers to any and the constraint is Date, generate an instance as Date and call the method on the result as Date
type DateArg<D extends Date> = D | number | string;
function toDate<D extends Date, R extends Date = D>(arg: DateArg<D>): R {
  if (arg instanceof Date) return new Date(arg.getTime()) as R;
  return new Date(arg as any) as R;
}
function addDays<D extends Date, R extends Date = D>(date: DateArg<D>, amount: number): R {
  const d = toDate<D, R>(date);
  d.setUTCDate(d.getUTCDate() + amount);
  return d;
}
console.log(addDays(new Date(Date.UTC(2020, 0, 31)), 2).toISOString());
console.log(addDays(0, 1).toISOString());
console.log(addDays("2020-01-01T00:00:00Z" as any, 1).toISOString());
