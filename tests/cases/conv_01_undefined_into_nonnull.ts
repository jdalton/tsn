// The overload signature says it returns R, but the implementation may return undefined (shapes in uuid, superstruct). At runtime there is only one implementation:
// undefined really flows to a place the type says cannot be null. Previously this passed C's 0 straight through (numbers printed as 0, strings as the empty string);
// Now what is written in is the "no value" of that representation, which prints as undefined just like Node.
function first<T, R = string>(xs: T[], g: (x: T) => R): R;
function first<T, R>(xs: T[], g: (x: T) => R): R | undefined {
  if (xs.length === 0) return undefined;
  return g(xs[0]);
}
const nums: number[] = [];
console.log(first([1, 2, 3], (x) => x * 2));
console.log(first(nums, (x) => x * 2));
console.log(first(["a"], (x) => x + "!"));

// The placeholder pattern: declare the field non-nullable, first put undefined! / null!, then assign the real value in init().
// On a non-nullable pointer slot "no value" is NULL (truthiness checks accept it); on a number slot it is the "no value" of the number representation.
class K {
  p: K = undefined!;
  q: K = null!;
  n: number = undefined!;
  f: (x: number) => number = undefined!;
  init(): void {
    this.p = this;
    this.q = this;
    this.n = 3;
    this.f = (x) => x + 1;
  }
}
const k = new K();
console.log(k.p ? "p" : "no p", k.q ? "q" : "no q", k.n ? "n" : "no n");
k.init();
console.log(k.n, k.f(1), k.p === k, k.q === k);
