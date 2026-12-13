export {};
// instanceof consults the target's Symbol.hasInstance (static class method, defineProperty on a function, plain objects),
// falling back to the prototype chain
class Even { static [Symbol.hasInstance](x: unknown) { return typeof x === "number" && x % 2 === 0; } }
console.log((2 as unknown) instanceof Even, (3 as unknown) instanceof Even, ({}) instanceof Even);
function Trait(this: unknown) {}
Object.defineProperty(Trait, Symbol.hasInstance, { value: (o: any) => !!o?.traits?.has("T") });
const tagged = { traits: new Set(["T"]) };
console.log(tagged instanceof (Trait as any), ({}) instanceof (Trait as any));
const duck = { [Symbol.hasInstance]: (o: any) => typeof o?.quack === "function" };
console.log({ quack() {} } instanceof (duck as any), {} instanceof (duck as any));
class Base {}
class Derived extends Base {}
console.log(new Derived() instanceof Base, new Base() instanceof Derived, [] instanceof Array, [] instanceof Object);
// inherited: a subclass of a class with a static hasInstance uses it (this = the subclass)
class Kind { static [Symbol.hasInstance](x: any) { return x?.kind === this.name; } }
class Cat extends Kind {}
console.log({ kind: "Cat" } instanceof Cat, { kind: "Dog" } instanceof Cat);
// errors: not an object, not callable
try { ({}) instanceof (1 as any); } catch (e) { console.log((e as Error).message); }
try { ({}) instanceof ({} as any); } catch (e) { console.log((e as Error).message); }
