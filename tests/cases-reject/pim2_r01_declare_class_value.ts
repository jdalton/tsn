// expect-error: declare
// An ambient class has no implementation: using it as a value is refused (before, it compiled as an empty class and crashed).
declare class Ext {
  constructor(n: number);
  n: number;
}
const e = new Ext(1);
console.log(e.n);
