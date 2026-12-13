// Calling a method on a type parameter inside a generic instantiation, where the parameter is any by the constraint (`toAffine(invertedZ?: any)`) but the implementation takes bigint: the argument is passed using the implementation's representation
interface Pt<T, P extends Pt<T, P>> {
  scaled(k?: T): T;
}
function make<T>(one: T, mul: (a: T, b: T) => T) {
  class Q implements Pt<T, Q> {
    readonly x: T;
    constructor(x: T) {
      this.x = x;
    }
    scaled(k?: T): T {
      return mul(this.x, k === undefined ? one : k);
    }
  }
  return Q;
}
function scaleAll<P extends Pt<any, P>>(ps: P[], ks: any[]): any[] {
  return ps.map((p, i) => p.scaled(ks[i]));
}
const Q = make<bigint>(1n, (a, b) => a * b);
const ks: any[] = [3n, undefined];
console.log(scaleAll([new Q(5n), new Q(7n)], ks).join(','));
