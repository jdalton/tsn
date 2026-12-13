// The second argument options to the Error constructor: when there is a cause it is written into the instance, otherwise it is only evaluated once
class E2 extends Error {
  constructor(m: string, o: ErrorOptions & { x: number }) {
    super(m, o);
  }
}
console.log(new E2("b", { x: 1 }).cause);
console.log(new E2("c", { x: 1, cause: "z" }).cause);
class E4 extends TypeError {}
const e4 = new E4("d", { cause: 42 });
console.log(e4.message, e4.cause, e4 instanceof TypeError);
console.log(new RangeError("e", {}).message);
