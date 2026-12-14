export {};

// Invoke through [[Call]] with too few and too many arguments. The longest shared
// signature passes some arguments on the stack, including the missing ones.
function capture(label: string) {
  return function six(this: { tag: string }, a: unknown, b: unknown, c: unknown, d: unknown, e: unknown, f: unknown) {
    console.log(label, this.tag, a, b, c, d, e, f);
  };
}
const six = capture("env");
Reflect.apply(six as Function, { tag: "short" }, [1, 2]);
Reflect.apply(six as Function, { tag: "long" }, [1, 2, 3, 4, 5, 6, 7]);

// Two same-arity functions must keep distinct identities and source text.
function first(x: unknown, y: unknown) { return x; }
function second(x: unknown, y: unknown) { return y; }
console.log(first.toString() === second.toString());
console.log(Reflect.apply(first, null, ["x", "y"]), Reflect.apply(second as Function, null, ["x"]));
console.log(Reflect.apply((...xs: unknown[]) => xs.length, null, [1, 2, 3]));

const Pair: any = function (this: any, x: unknown, y: unknown) {
  if (!new.target) return [this.tag, x, y].join("/");
  this.value = [new.target === Pair, x, y].join("/");
};
console.log(Reflect.apply(Pair, { tag: "call" }, [1, 2]), new Pair(1, 2).value);
class Base {
  constructor(x: number, y: number) {
    console.log("new", new.target === Derived, x, y);
  }
}
class Derived extends Base {}
new Derived(3, 4);
try { Reflect.apply(Base as any, null, [1, 2]); } catch (e) { console.log(e instanceof TypeError); }
try {
  Reflect.apply((a: unknown, b: unknown) => { throw b; }, null, [0, "caught"]);
} catch (e) { console.log(e); }
