// §11.2 declared `number` fields (w-v2slot task 2): reads are checked once and then numbers; legal programs never see
// the check fail (a lie, a string stored through `any`, throws a TypeError at the read: not comparable with Node, not here).
class Counter {
  count = 0;
  step: number;
  total: number = 1.5;
  constructor(step: number, public scale: number) {
    this.step = step;
  }
  tick(): number {
    this.count += this.step;
    this.total = this.total * this.scale + this.count;
    return this.count;
  }
  sum(n: number): number {
    let s = 0;
    for (let i = 0; i < n; i++) s += this.tick() + this.step;
    return s;
  }
}

const c = new Counter(3, 0.5);
console.log(c.sum(10), c.count, c.total.toFixed(6), c.scale);

// declared but assigned after `this` is observed: the field may be read as undefined, no check
class Late {
  v: number;
  constructor() {
    this.show();
    this.v = 7;
  }
  show(): void {
    console.log("late", this.v);
  }
}
new Late().show();

// a base constructor calls an override that reads a subclass field before its initializer ran
class Base {
  constructor() {
    this.init();
  }
  init(): void {}
}
class Derived extends Base {
  w: number = 5;
  init(): void {
    console.log("derived init", this.w);
  }
  get2(): number {
    return this.w * 2;
  }
}
console.log(new Derived().get2());

// a subclass redeclares the field without an initializer (useDefineForClassFields: undefined until its constructor
// assigns it, and a method reads it before that)
class P {
  x: number = 1;
  getX(): number {
    return this.x;
  }
}
class Q extends P {
  declare x: number;
}
class R extends P {
  x: number;
  constructor() {
    super();
    this.v();
    this.x = 2;
  }
  v(): void {
    console.log("R before", this.getX());
  }
}
console.log(new P().getX(), new Q().getX(), new R().getX());

// a structural object typed as the class
class Pt {
  x = 0;
  y = 0;
}
function norm(p: Pt): number {
  return Math.sqrt(p.x * p.x + p.y * p.y);
}
const lit: Pt = { x: 3, y: 4 };
console.log(norm(lit), norm(new Pt()));

class Box {
  n = 1;
  twice(): number {
    return this.n * 2;
  }
}
// numbers stored by generic paths stay fine
const b2 = new Box();
Object.assign(b2, { n: 21 });
(b2 as any)["n"] = 4;
console.log(b2.twice());
for (let i = 0; i < 3; i++) {
  const o = new Counter(i, 1);
  o.tick();
  console.log(o.count, o.total);
}
