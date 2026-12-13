// A class value whose construct signature produces an interface / an interface with [Symbol.hasInstance] (@noble/curves's WeierstrassPointCons / CurvePointCons)
interface Field<T> { ORDER: bigint; add(a: T, b: T): T; }
interface CPoint<P extends CPoint<P>> { add(o: P): P; is0(): boolean; }
interface CPointCons<P extends CPoint<P>> {
  [Symbol.hasInstance]: (item: unknown) => boolean;
  ZERO: P;
  Fp: Field<bigint>;
  fromX(x: bigint): P;
}
interface WPoint<T> extends CPoint<WPoint<T>> { readonly x: T; toStr(): string; }
interface WPointCons<T> extends CPointCons<WPoint<T>> { new (x: T): WPoint<T>; fromX(x: bigint): WPoint<T>; }
class F implements Field<bigint> {
  ORDER: bigint;
  constructor(o: bigint) { this.ORDER = o; }
  add(a: bigint, b: bigint): bigint { return (a + b) % this.ORDER; }
}
function validate<P extends CPoint<P>>(Point: CPointCons<P>): string {
  if (typeof (Point as unknown) !== 'function') throw new Error('not a ctor');
  const f = Point.fromX;
  return 'ok ' + typeof f + ' ' + Point.ZERO.is0() + ' ' + Point.Fp.ORDER;
}
function curve(Fp: Field<bigint>, show: (x: bigint) => string): WPointCons<bigint> {
  class Point implements WPoint<bigint> {
    static ZERO: Point = new Point(0n);
    static Fp = Fp;
    readonly x: bigint;
    constructor(x: bigint) { this.x = x; }
    static fromX(x: bigint): Point { return new Point(x); }
    add(o: Point): Point { return new Point(Fp.add(this.x, o.x)); }
    is0(): boolean { return this.x === 0n; }
    toStr(): string { return 'P(' + show(this.x) + ')'; }
  }
  console.log(validate(Point));
  return Point;
}
function use(P: WPointCons<bigint>): string {
  const { Fp, ZERO } = P;
  const a = P.fromX(5n);
  const b = new P(9n);
  const g = P.fromX;
  return a.add(b).toStr() + ' ' + Fp.ORDER + ' ' + ZERO.toStr() + ' ' + g(3n).toStr() + ' ' + validate(P);
}
const P7 = curve(new F(7n), (x) => x.toString());
const P11 = curve(new F(11n), (x) => '#' + x);
console.log(use(P7), use(P11));
