// expect-error: error[TSN2001]: x instanceof ZeroArray: it is an Array subclass that only fills initial values, so its instances are represented as arrays and cannot be distinguished from plain arrays, not supported yet
// An instance of an Array subclass with only its initial value filled is represented by the array itself: instanceof can't distinguish it from a plain array; explicitly rejected.
class ZeroArray extends Array<number> {
  constructor(size: number) {
    super(size)
    this.fill(0)
  }
}
const z: unknown = new ZeroArray(2)
console.log(z instanceof ZeroArray)
