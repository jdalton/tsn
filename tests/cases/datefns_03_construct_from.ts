const constructFromSymbol = Symbol.for("constructDateFrom");
type DateArg<DateType extends Date> = DateType | number | string;
interface ConstructableDate extends Date {
  [constructFromSymbol]: <DateType extends Date = Date>(value: DateArg<Date> & {}) => DateType;
}
interface GenericDateConstructor<DateType extends Date = Date> {
  new (): DateType;
  new (value: DateArg<Date> & {}): DateType;
}
type ContextFn<DateType extends Date> = (value: DateArg<Date> & {}) => DateType;

function constructFrom<DateType extends Date | ConstructableDate, ResultDate extends Date = DateType>(
  date: DateArg<DateType> | ContextFn<ResultDate> | undefined,
  value: DateArg<Date> & {},
): ResultDate {
  if (typeof date === "function") return date(value);
  if (date && typeof date === "object" && constructFromSymbol in date)
    return date[constructFromSymbol](value);
  if (date instanceof Date)
    return new (date.constructor as GenericDateConstructor<ResultDate>)(value);
  return new Date(value) as ResultDate;
}
function toDate<DateType extends Date | ConstructableDate, ResultDate extends Date = DateType>(
  argument: DateArg<DateType>, context?: ContextFn<ResultDate> | undefined): ResultDate {
  return constructFrom(context || argument, argument);
}
console.log(toDate(new Date(5)).getTime());
console.log(toDate(7).getTime());
console.log(toDate("2020-01-01T00:00:00Z").getTime());
console.log(constructFrom(new Date(1), 99).getTime());
console.log(constructFrom((v) => new Date(+v + 1), 99).getTime());
