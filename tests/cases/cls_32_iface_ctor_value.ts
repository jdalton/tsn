// A generic function returning a type whose construct signature produces an interface (PtCons<T>), whose value is a class declared inside the function
interface Pt<T> { readonly x: T; add(o: Pt<T>): Pt<T>; }
interface PtCons<T> { new (x: T): Pt<T>; ZERO: Pt<T>; fromX(x: T): Pt<T>; }
function curve<T>(zero: T, addf: (a: T, b: T) => T): PtCons<T> {
  class Point implements Pt<T> {
    static ZERO: Point = new Point(zero);
    readonly x: T;
    constructor(x: T) { this.x = x; }
    static fromX(x: T): Point { return new Point(x); }
    add(o: Point): Point { return new Point(addf(this.x, o.x)); }
  }
  return Point;
}
const C = curve<bigint>(0n, (a, b) => a + b);
console.log(C.fromX(3n).add(new C(4n)).x, C.ZERO.x);
