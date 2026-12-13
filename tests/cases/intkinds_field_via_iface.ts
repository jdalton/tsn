// tsn-node-flags: --experimental-transform-types
// w-intkinds: a class field written through another view of the same storage. The class instance reaches an interface-typed
// parameter of a function that is called indirectly (no direct call: flow had no conversion edge), or a base-class method reads a
// field that a subclass redeclares. The field must not be inferred integer from the class's own writes alone.
interface HasI { i: number }
class C {
  i = 0;
  get(): number { return this.i * 2; }
}
function setI(o: HasI, v: number): void { o.i = v; }
const fs: ((o: HasI, v: number) => void)[] = [setI];
const c = new C();
console.log(c.get(), c.i);
fs[0](c, 1.5);
console.log(c.get(), c.i);
// a base method reading a field the subclass redeclares with a fractional initializer
class A {
  x = 1;
  twice(): number { return this.x * 2; }
}
class B extends A {
  x = 0.25;
}
const items: A[] = [new A()];
console.log(items[0].twice(), new B().twice());
// the same through `new` arguments
class Box { constructor(public o: HasI) {} bump(): void { this.o.i = this.o.i + 0.5; } }
const c2 = new C();
new Box(c2).bump();
console.log(c2.get(), c2.i);
// a generic callee writing through its constraint, and an object literal holding the instance
function setG<T extends HasI>(o: T, v: number): T { o.i = v; return o; }
const c3 = new C();
setG(c3, 2.5);
console.log(c3.get(), c3.i);
const c4 = new C();
const holder: { h: HasI } = { h: c4 };
holder.h.i = 3.25;
console.log(c4.get(), c4.i);
