export {};
class Point {
  x: number;
  y: number;
  label = "pt";
  static count = 0;
  static origin: Point;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    Point.count++;
  }
  norm() { return this.x * this.x + this.y * this.y; }
  get sum() { return this.x + this.y; }
  set sum(v: number) { this.x = v - this.y; }
  static make(v: number) { return new Point(v, v); }
  toString() { return `(${this.x}, ${this.y})`; }
}
Point.origin = new Point(0, 0);
const p = new Point(3, 4);
console.log(p, p.norm(), p.sum, Point.count, p.toString(), `${p.toString()}`);
p.sum = 10;
console.log(p.x, p.sum, Point.make(2), Point.count, Point.origin);
console.log(p instanceof Point, Point, typeof Point, Point.prototype.constructor === Point);

class Animal {
  name: string;
  constructor(name: string) { this.name = name; }
  speak() { return `${this.name} makes a sound`; }
  get kind() { return "animal"; }
  static create(n: string) { return new this(n); }
}
class Dog extends Animal {
  tricks: string[] = [];
  constructor(name: string, public_: number) {
    super(name + "!");
    this.tricks.push("sit");
  }
  speak() { return super.speak() + " (woof)"; }
  get kind() { return "dog/" + super.kind; }
}
class Puppy extends Dog {
  age = 1;
  speak() { return "small " + super.speak(); }
}
const d = new Dog("Rex", 3);
const pp = new Puppy("Bit", 1);
console.log(d, d.speak(), d.kind, d instanceof Dog, d instanceof Animal, d instanceof Puppy);
console.log(pp, pp.speak(), pp.kind, pp instanceof Dog, Puppy, Dog);
console.log(Dog.create("Z"), Puppy.create("Q") instanceof Puppy);

// class expressions, names, this in arrows inside methods, fields with arrows
const Counter = class {
  n = 0;
  inc = () => { this.n++; return this; };
  addAll(xs: number[]) { xs.forEach((x) => { this.n += x; }); return this.n; }
};
const c = new Counter();
c.inc().inc();
console.log(c.n, c.addAll([1, 2, 3]), Counter, new Counter());
const Named = class Inner { static who() { return Inner.name; } };
console.log(Named.who(), Named);
function makeClass(base: number) {
  return class Made { v = base; get twice() { return this.v * 2; } };
}
const M = makeClass(21);
console.log(new M().twice, new M());
class Empty {}
class Sub extends Empty {}
console.log(new Empty(), new Sub(), new Sub() instanceof Empty);
class Statics {
  static a = 1;
  static b = Statics.a + 1;
  static c: number;
  static { Statics.c = this.a + this.b; }
}
console.log(Statics.a, Statics.b, Statics.c, Statics);
class WithCtorReturn { constructor() { return { other: true }; } }
console.log(new WithCtorReturn());
class Base2 { constructor(public_: number) { console.log("Base2 new.target ok", new.target === Derived2); } }
class Derived2 extends Base2 {}
new Derived2(1);
// parameter properties: fields declared first (undefined), assigned at the start of the body / right after super()
class PP { tag = "t"; constructor(public a: number, private b = a * 2, readonly c?: string) { console.log("PP body", this.a, this.b); } sum() { return this.a + this.b; } }
console.log(new PP(1), new PP(2, 5, "c").sum());
class PQ extends PP { extra = 9; constructor(protected d: number) { console.log("before super"); super(d); console.log("after super", this.d); } }
console.log(new PQ(4));
