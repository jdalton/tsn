// date-fns max / min: the callback assigns an outer Date | undefined variable (the variable must be captured by reference), and Dates are compared with < (by timestamp)
function mx(dates: Date[]): Date {
  let result: Date | undefined;
  dates.forEach((date) => {
    if (!result || result < date) result = date;
  });
  return result || new Date(NaN);
}
function mn<R extends Date>(dates: R[]): R {
  let result: R | undefined;
  dates.forEach((date) => {
    if (!result || result > date) result = date;
  });
  return result!;
}
const a = new Date(Date.UTC(2021, 10, 6));
const b = new Date(Date.UTC(2020, 1, 29));
console.log(mx([b, a, b]).toISOString(), a < b, a > b, b <= a, a >= a, a <= new Date(a.getTime()));
console.log(mn([a, b, a]).toISOString());
