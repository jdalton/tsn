// A method that only reads a field runs its contract body on an instance whose field was made read-only afterwards
// (Object.defineProperty writable: false, Object.freeze): the entry check lets a read-only key pass when the method
// only reads it (rt/tsn2_contract.h tsn2_ctr_why), so the verify build's proof check of the slot read must as well.
// A method that writes the field runs its generic body there and throws as JS does. (The labels printed are not the
// method names: a string constant passed to a call counts as a write of that key, and the method would get no contract.)
class P {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  sum(): number {
    let t = 0;
    for (let i = 0; i < 3; i++) t += this.x + this.y;
    return t;
  }
  bump(): number {
    for (let i = 0; i < 2; i++) this.x += this.y;
    return this.x;
  }
}
// an object-literal method (receiver contract): the same
function make(a: number) {
  return {
    a,
    b: a * 2,
    total(): number {
      let t = 0;
      for (let i = 0; i < 3; i++) t += this.a + this.b;
      return t;
    },
  };
}
const ps: P[] = [];
for (let i = 0; i < 8; i++) ps.push(new P(i, 1));
Object.defineProperty(ps[2], "y", { value: 50, writable: false });
Object.freeze(ps[5]);
Object.defineProperty(ps[6], "x", { value: 7, enumerable: false });
let t = 0;
for (let r = 0; r < 200; r++) for (const p of ps) t += p.sum();
console.log("sums", t, ps[2].sum(), ps[5].sum(), ps[6].sum());
const out: string[] = [];
for (const p of ps) {
  try {
    out.push(String(p.bump()));
  } catch (e) {
    out.push((e as Error).constructor.name);
  }
}
console.log("bumps", out.join(" "), ps[2].y, ps[5].x, Object.keys(ps[6]).join(","));
const ls = [make(1), make(2), make(3)];
Object.freeze(ls[1]);
Object.defineProperty(ls[2], "b", { value: 100, writable: false });
let u = 0;
for (let r = 0; r < 200; r++) for (const l of ls) u += l.total();
console.log("totals", u, ls[1].total(), ls[2].total());
