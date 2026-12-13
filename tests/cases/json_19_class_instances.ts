// Testing outputting class instances as JSON: in field declaration order, with the parent class's fields first; methods, get properties, # private fields, and static members are not output.
class Vec {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  get sum(): number {
    return this.x + this.y;
  }
}

class Shape {
  static count = 0;
  name: string;
  origin: Vec;
  tags: string[] = [];
  visible = true;
  note?: string;
  #secret = 42;
  constructor(name: string, origin: Vec) {
    this.name = name;
    this.origin = origin;
    Shape.count++;
  }
  secret(): number {
    return this.#secret;
  }
}

class Circle extends Shape {
  radius: number;
  constructor(origin: Vec, radius: number) {
    super("circle", origin);
    this.radius = radius;
  }
  area(): number {
    return Math.round(Math.PI * this.radius * this.radius);
  }
}

class Box extends Shape {
  size: Vec;
  children: Shape[] = [];
  constructor(origin: Vec, size: Vec) {
    super("box", origin);
    this.size = size;
  }
}

const v = new Vec(3, 4);
console.log(JSON.stringify(v), v.length(), v.sum);
const c = new Circle(new Vec(1, 1), 2);
c.tags.push("round");
console.log(JSON.stringify(c), c.area(), c.secret());
const b = new Box(v, new Vec(10, 20));
b.note = "container";
b.children.push(c);
b.children.push(new Circle(new Vec(0, 0), 1));
console.log(JSON.stringify(b));
console.log(JSON.stringify(b, null, 2));

const shapes: Shape[] = [c, b, new Shape("plain", new Vec(9, 9))];
console.log(JSON.stringify(shapes).length, JSON.stringify(shapes.map((s) => s.name)), Shape.count);
console.log(JSON.stringify({ first: shapes[0], count: shapes.length }));

function dump(x: unknown): string {
  return JSON.stringify(x) ?? "undefined";
}
console.log(dump(v), dump([v, c]), dump({ v: v }));

interface Plain { x: number; y: number }
const plain = JSON.parse(JSON.stringify(v)) as Plain;
const again = new Vec(plain.x, plain.y);
console.log(again.length(), again.sum, JSON.stringify(again) === JSON.stringify(v));

class Counter {
  count = 0;
  step = 1;
  history: number[] = [];
  bump(): void {
    this.count += this.step;
    this.history.push(this.count);
  }
}
const counter = new Counter();
counter.bump();
counter.bump();
console.log(JSON.stringify(counter));
try {
  throw new Error("boom");
} catch (e) {
  console.log(JSON.stringify(e), JSON.stringify({ e: e }), JSON.stringify([e]));
}
