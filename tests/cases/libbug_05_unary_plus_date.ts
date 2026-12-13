// libbug_05: unary +x on a Date should yield date.getTime() (ToNumber goes through valueOf),
// it used to treat the object pointer directly as a number, and the generated C compares struct C_Date * with double, so gcc fails to compile.
// date-fns's isValid, getTimezoneOffsetInMilliseconds, and differenceInCalendarDays all rely on +date.
const x = new Date(86400000);
console.log(typeof +x, +x === 86400000, String(+x));
console.log(+x - 0, +x / 1000);
console.log(Number(x), Number(x) === x.getTime());
console.log(+new Date(0), +new Date("2020-01-01T00:00:00Z"));
const bad = new Date(NaN);
console.log(+bad === +bad, String(+bad));

// A hand-written class: valueOf() returns a number, and unary plus also goes through it
class Money {
  cents: number;
  constructor(c: number) {
    this.cents = c;
  }
  valueOf(): number {
    return this.cents / 100;
  }
}
const m = new Money(1250);
console.log(+m, Number(m), +m * 2);
