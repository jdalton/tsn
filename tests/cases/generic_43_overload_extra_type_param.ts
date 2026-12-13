// The call matches one overload signature, while the implementation body has one more type parameter (poly<T, P extends PolyStorage<T>> from @noble/curves): erased by the constraint
type Storage<T> = T[];
type Create<P extends Storage<T>, T> = (len: number, elm?: T) => P;
type PolyFn<P extends Storage<T>, T> = { create: Create<P, T>; add(a: P, b: P): P; sum(a: P): T };
function poly<T>(zero: T, add: (a: T, b: T) => T, create?: undefined): PolyFn<T[], T>;
function poly<T, P extends Storage<T>>(zero: T, add: (a: T, b: T) => T, create: Create<P, T>): PolyFn<P, T>;
function poly<T, P extends Storage<T>>(zero: T, add: (a: T, b: T) => T, create?: Create<P, T>): PolyFn<any, T> {
  const _create = create || (((len: number, elm?: T): T[] => new Array(len).fill(elm ?? zero)) as Create<P, T>);
  return {
    create: _create,
    add(a: P, b: P): P {
      const r = _create(a.length);
      for (let i = 0; i < a.length; i++) r[i] = add(a[i], b[i]);
      return r;
    },
    sum(a: P): T {
      let s = zero;
      for (const x of a) s = add(s, x);
      return s;
    },
  };
}
const P = poly(0n, (a, b) => a + b);
const a = P.create(3, 2n);
const b = P.add(a, [1n, 2n, 3n]);
console.log(b.join(','), P.sum(b));
