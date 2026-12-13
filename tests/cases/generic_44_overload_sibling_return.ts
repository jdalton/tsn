// The call matches the overload with only T, while the implementation has one more, P: P is matched from another overload's return type (PolyFn<T[], T> against PolyFn<P, T>); types built from P in the implementation body (narrowing, subscript positions replaced by the constraint) are computed per instantiation; array-like constraints are erased as dynamic values; an interface method nobody implements dispatches to a runtime stop (poly from @noble/curves fft.ts)
interface MutableArrayLike<T> { [n: number]: T; readonly length: number; }
type Storage<T> = T[] | (MutableArrayLike<T> & ArrayBufferView);
type FFT<T> = { direct<P extends MutableArrayLike<T>>(values: P): P };
type Create<P extends Storage<T>, T> = (len: number, elm?: T) => P;
type PolyFn<P extends Storage<T>, T> = { create: Create<P, T>; mul(a: P, b: P | T): P };
function poly<T>(zero: T, mul: (a: T, b: T) => T, create?: undefined, fft?: FFT<T>): PolyFn<T[], T>;
function poly<T, P extends Storage<T>>(zero: T, mul: (a: T, b: T) => T, create: Create<P, T>, fft?: FFT<T>): PolyFn<P, T>;
function poly<T, P extends Storage<T>>(zero: T, mul: (a: T, b: T) => T, create?: Create<P, T>, fft?: FFT<T>): PolyFn<any, T> {
  const _create = create || (((len: number, elm?: T): T[] => new Array(len).fill(elm ?? zero)) as Create<P, T>);
  const isPoly = (x: any): x is P => Array.isArray(x);
  return {
    create: _create,
    mul(a: P, b: P | T): P {
      if (isPoly(b)) {
        if (fft) {
          const A = fft.direct(a);
          const B = fft.direct(b);
          for (let i = 0; i < A.length; i++) A[i] = mul(A[i], B[i]);
          return A;
        }
        const r = _create(a.length);
        for (let i = 0; i < a.length; i++) r[i] = mul(a[i], b[i]);
        return r;
      }
      const r = _create(a.length);
      for (let i = 0; i < a.length; i++) r[i] = mul(a[i], b);
      return r;
    },
  };
}
const P = poly(1n, (a, b) => a * b);
console.log(P.mul([1n, 2n], [3n, 4n]).join(','), P.mul([5n, 6n], 2n).join(','));
