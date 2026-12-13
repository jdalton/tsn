// @noble/curves' `point instanceof this.Point`: the right side is a class value stored in a field, whose type is an interface with a construct signature
// (CurvePointCons<P>), the left side stored by interface (CurvePoint). Looked up by class record.
interface Pt { x: number; add(o: Pt): Pt }
interface PtCons<P extends Pt> { new (x: number): P; ZERO: P }
class A implements Pt {
  static ZERO = new A(0);
  x: number;
  constructor(x: number) { this.x = x; }
  add(o: Pt): Pt { return new A(this.x + o.x); }
}
class B implements Pt {
  static ZERO = new B(0);
  x: number;
  constructor(x: number) { this.x = x; }
  add(o: Pt): Pt { return new B(this.x * 10 + o.x); }
}
class Mul<PC extends PtCons<Pt>> {
  private readonly Point: PC;
  constructor(Point: PC) { this.Point = Point; }
  private assertPoint(point: Pt): void {
    if (!(point instanceof this.Point)) throw new TypeError('"point" expected Point instance, got type=' + typeof point);
  }
  twice(p: Pt): number {
    this.assertPoint(p);
    return p.add(p).x;
  }
}
const ma = new Mul(A), mb = new Mul(B);
console.log(ma.twice(new A(3)), mb.twice(new B(3)));
try { ma.twice(new B(1)); } catch (e) { console.log((e as Error).message); }
