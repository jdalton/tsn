// bugs.md 12-04 (B): the signature has ...rest, the implementation called has fixed parameters: arguments follow the implementation.
abstract class S { abstract set(...args: number[]): number; }
class T extends S { set(a: number, b: number, c: number) { return a * 100 + b * 10 + c; } }
const t = new T();
console.log(t.set(1, 2, 3));
const s: S = t;
console.log(s.set(4, 5, 6));
class U extends S { set(...xs: number[]) { return xs.length; } }
const u: S = new U();
console.log(u.set(1, 2, 3, 4));
