// A class instance put into unknown and taken back as a type (`x as unknown as C`): on the way back, check whether it is this class or a subclass
// (Two monomorphized layouts of the same generic class differ; checking only "is a class instance" would read one as the other, see the docs/bugs.md 12-04 w-reflect entry).
class Animal {
  name: string;
  constructor(name: string) { this.name = name; }
  speak(): string { return this.name + " ..."; }
}
class Dog extends Animal {
  speak(): string { return this.name + " woof"; }
}
class Box<T> {
  private readonly v: T;
  constructor(v: T) { this.v = v; }
  get(): T { return this.v; }
}
function back(x: unknown): Animal { return x as Animal; }
const items: unknown[] = [new Animal("a"), new Dog("d")];
for (const it of items) console.log(back(it).speak());
const b: unknown = new Box<number>(3);
console.log((b as Box<number>).get() + 1);
function make<T>(v: T): Box<T> { return new Box<T>(v) as unknown as Box<T>; }
console.log(make("s").get(), make(2).get());
