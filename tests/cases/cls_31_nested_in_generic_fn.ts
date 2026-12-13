// A class declared inside a generic function: one copy per type argument (T=bigint / T=string), returning typeof the class, and outside new / call static methods / read static fields
function curve<T>(zero: T, addf: (a: T, b: T) => T, show: (a: T) => string) {
  class Point {
    static ZERO: Point = new Point(zero);
    readonly x: T;
    constructor(x: T) { this.x = x; }
    static fromX(x: T): Point { return new Point(x); }
    add(o: Point): Point { return new Point(addf(this.x, o.x)); }
    toString(): string { return 'P(' + show(this.x) + ')'; }
  }
  return Point;
}
const C = curve<bigint>(0n, (a, b) => a + b, (a) => a.toString());
const D = curve<string>('', (a, b) => a + b, (a) => a);
console.log(C.fromX(3n).add(new C(4n)).toString(), D.fromX('a').add(D.fromX('b')).toString(), D.ZERO.toString());
