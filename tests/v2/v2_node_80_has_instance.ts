// Function.prototype[Symbol.hasInstance] (undici's webidl takes it as a function), instanceof of bound functions and proxies.
const hasInstance = Function.call.bind(Function.prototype[Symbol.hasInstance] as any) as unknown as (f: unknown, v: unknown) => boolean;
class A {}
class B extends A {}
console.log(hasInstance(A, new B()), hasInstance(B, new A()), hasInstance(A, 1), hasInstance({}, {}), hasInstance(undefined, {}));
const d = Object.getOwnPropertyDescriptor(Function.prototype, Symbol.hasInstance)!;
console.log(d.writable, d.enumerable, d.configurable, d.value.name, d.value.length);
console.log(A[Symbol.hasInstance](new B()), [1].map(Array[Symbol.hasInstance], Array));
const Bound = B.bind(null) as any;
console.log(new B() instanceof Bound, new A() instanceof Bound, new Bound() instanceof B);
class Even {
  static [Symbol.hasInstance](n: unknown) { return typeof n === "number" && n % 2 === 0; }
}
console.log((2 as any) instanceof Even, (3 as any) instanceof Even, hasInstance(Even, 2), hasInstance(Even, new Even()));
for (const r of [{}, 1, () => 1] as any[]) {
  try {
    console.log(({}) instanceof r);
  } catch (e) {
    console.log((e as Error).message);
  }
}
