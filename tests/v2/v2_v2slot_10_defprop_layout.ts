// Regression: an accessor defined on the prototype after the class escaped makes
// `this.b = b` in the constructor call the setter, so instances lack the class's field layout. The entry contract of
// `sum` threw "this does not have the class's field layout"; a failed layout / this check now runs the generic body.
class P {
  declare a: number;
  declare b: number;
  constructor(a: number, b: number) {
    this.a = a;
    this.b = b;
  }
  sum(): number {
    return this.a + this.b;
  }
}

function escape(x: unknown): unknown {
  try {
    throw x;
  } catch (e) {
    return e;
  }
}

let hot = 0;
for (let i = 0; i < 1000; i++) hot += new P(i, 1).sum();
console.log("before", hot);

const C = escape(P) as typeof P;
Object.defineProperty(C.prototype, "b", {
  set(this: any, v: number) {
    this._b = v * 10;
  },
  get(this: any) {
    return this._b;
  },
  configurable: true,
});

console.log(new P(2, 3).sum());
let t = 0;
for (let i = 0; i < 1000; i++) t += new P(i, 1).sum();
console.log("after", t);
const q = new P(1, 2);
console.log(Object.keys(q).join(","), q.sum());
