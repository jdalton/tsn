export {};
// Function.prototype[Symbol.hasInstance]: there, not replaceable, OrdinaryHasInstance when called; instanceof a bound function.
const hi = Function.prototype[Symbol.hasInstance];
console.log(typeof hi, hi.name, hi.length);
const d = Object.getOwnPropertyDescriptor(Function.prototype, Symbol.hasInstance)!;
console.log(d.writable, d.enumerable, d.configurable, d.value === hi);

class A {}
class B extends A {}
const a: unknown = new A();
const b: unknown = new B();
console.log(A[Symbol.hasInstance](b), B[Symbol.hasInstance](a), hi.call(A, b), hi.call(B, a), hi.call(A, 1), hi.call(A, undefined));
console.log(hi.call({} as unknown as Function, b), hi.call(undefined as unknown as Function, b));

// (undici's webidl: the function as a value, its `this` first)
const hasInst = Function.call.bind(Function.prototype[Symbol.hasInstance]) as unknown as (f: unknown, v: unknown) => boolean;
console.log(hasInst(A, b), hasInst(B, a), hasInst(Map, new Map()), hasInst(Map, new Set()));

const BA = A.bind(null) as unknown as typeof A;
const BB = (BA as unknown as Function).bind(null, 1) as unknown as typeof A;
console.log(b instanceof BA, a instanceof BB, ({} as unknown) instanceof BB, hi.call(BA, a));

class Even {
  static [Symbol.hasInstance](n: unknown): boolean { return typeof n === "number" && n % 2 === 0; }
}
console.log((2 as unknown) instanceof Even, (3 as unknown) instanceof Even, (new Even() as unknown) instanceof Even);

function show(f: () => unknown): void {
  try { console.log(f()); } catch (e) { console.log((e as Error).name + ": " + (e as Error).message); }
}
const arrow = () => 1;
show(() => a instanceof (arrow as unknown as typeof A));
show(() => hi.call(arrow, a));
show(() => hi.call(arrow, 1));
show(() => (1 as unknown) instanceof (arrow as unknown as typeof A));
show(() => a instanceof ({} as unknown as typeof A));
show(() => a instanceof (1 as unknown as typeof A));
show(() => a instanceof (Object.create(Function.prototype) as typeof A));
show(() => Reflect.set(A, Symbol.hasInstance, () => true));
show(() => a instanceof B);
