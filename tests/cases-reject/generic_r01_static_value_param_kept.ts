// expect-error: error[TSN2003]: no class in the program can be used as this class value (fromAff)
// Calling a method on a type parameter inside a generic instance (p.toAff(), P extends Pt<any, P>): the result is the representation returned by the actually-called class's implementation,
// not the one computed from the constraint (the kind whose fields are dynamic values); a static method on a class value used as a wider function value, the parameter going through dynamic value conversion when only read (@noble/curves's normalizeZ)
type Aff<T> = { x: T; y: T };
interface Pt<T, P extends Pt<T, P>> {
  toAff(): Aff<T>;
  same(o: P): boolean;
}
interface PtCons<P extends Pt<any, P>> {
  [Symbol.hasInstance]: (item: unknown) => boolean;
  fromAff(a: Aff<P extends Pt<infer F, any> ? F : never>): P;
}
const seen: unknown[] = [];
function make<T>(tag: string) {
  class Point implements Pt<T, Point> {
    readonly x: T;
    readonly y: T;
    constructor(x: T, y: T) {
      this.x = x;
      this.y = y;
    }
    toAff(): Aff<T> {
      return { x: this.x, y: this.y };
    }
    same(o: Point): boolean {
      return o.x === this.x && o.y === this.y;
    }
    static fromAff(a: Aff<T>): Point {
      const { x, y } = a || {};
      if (!a || x === undefined) throw new Error('bad ' + tag);
      if (a instanceof Point) throw new Error('projective');
      seen.push(a);
      return new Point(x, y);
    }
  }
  return Point;
}
function norm<P extends Pt<any, P>, PC extends PtCons<P>>(c: PC, ps: P[]): P[] {
  return ps.map((p) => c.fromAff(p.toAff()));
}
function check(pc: PtCons<any>): string {
  const f = pc.fromAff;
  return typeof f;
}
const P = make<bigint>('big');
console.log(check(P));
const r = norm(P, [new P(1n, 2n), new P(3n, 4n)]);
console.log(r.map((p) => `${p.x},${p.y}`).join(' '), r[0].same(new P(1n, 2n)));
console.log(seen.length);
const a = r[1].toAff();
const b = a;
console.log(a === b, a.x + a.y);
