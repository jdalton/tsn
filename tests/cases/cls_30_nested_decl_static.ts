// A class declared inside a function: captures outer parameters, static fields are per-call copies (the initializer news itself), and an earlier inner function captures the class name (@noble/curves's weierstrass)
function curve(zero: bigint, addf: (a: bigint, b: bigint) => bigint) {
  function isPt(o: unknown): boolean { return o instanceof Point; }
  class Point {
    static ZERO: Point = new Point(zero);
    static count = 0;
    readonly x: bigint;
    constructor(x: bigint) { this.x = x; Point.count++; }
    static fromX(x: bigint): Point { return new Point(x); }
    add(o: Point): Point { return new Point(addf(this.x, o.x)); }
    isZero(): boolean { return this.x === Point.ZERO.x; }
  }
  console.log(isPt(Point.ZERO));
  return Point;
}
const C = curve(0n, (a, b) => a + b);
const D = curve(10n, (a, b) => a * b);
console.log(C.fromX(3n).add(new C(4n)).x, C.ZERO.x, C.count, D.ZERO.x, D.fromX(3n).add(D.fromX(5n)).x, D.count, C.ZERO.isZero());
