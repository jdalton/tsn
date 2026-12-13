// expect-error: error[TSN1002]: instance made by Object.create(P.prototype, …): field n always has a value but is not assigned before the instance is used, not supported yet
// The instance created by Object.create does not run the constructor: the field n that is guaranteed to have a value is not assigned before describe() (JS reads undefined).
class P {
  n: number;
  s: string;
  constructor() { this.n = 1; this.s = "x"; }
  describe() { return this.s + this.n; }
}
const copy: P = Object.create(P.prototype);
copy.s = "y";
console.log(copy.describe());
copy.n = 2;
