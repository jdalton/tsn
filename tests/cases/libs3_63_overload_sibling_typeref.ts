// The matching overload writes `Array<T>` (a type reference) in its return type, while the other two write the implementation's extra type parameter P in the same position:
// When comparing "whether the overloads agree", taking .text() on a type-reference node crashes the compiler (encountered in rxjs)
interface Box<P, T> { p: P; t: T }
function mk<T>(t: T): Box<Array<T>, T>;
function mk<T, P>(t: T, p: P): Box<P, T>;
function mk<T, P>(t: T, p: P, q: number): Box<P, T>;
function mk<T, P>(t: T, p?: P, q?: number): Box<P, T> {
  return { p: (p ?? [t]) as P, t: q === undefined ? t : t };
}
const b = mk(5);
console.log(JSON.stringify(b.p), b.t);
