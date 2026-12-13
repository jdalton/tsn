// Interface dispatch through a method table: more producers than the guarded chain takes (classes, subclasses that
// override, an object literal, a struct with function fields), member calls, reads, stores and compound updates
// through the interface, in a loop that switches producers (inline cache misses) and repeats them (hits).
interface Shape {
  area(): number;
  label(): string;
  scale: number;
}
class Sq implements Shape {
  scale = 1;
  s: number;
  constructor(s: number) { this.s = s; }
  area() { return this.s * this.s * this.scale; }
  label() { return "sq" + this.s; }
}
class Rect implements Shape {
  scale = 1;
  w: number;
  h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; }
  area() { return this.w * this.h * this.scale; }
  label() { return "rect" + this.w + "x" + this.h; }
}
class Tri implements Shape {
  scale = 2;
  area() { return 3 * this.scale; }
  label() { return "tri"; }
}
class BigTri extends Tri {
  area() { return 100 * this.scale; }
}
class Circ implements Shape {
  scale = 1;
  area() { return Math.round(3.14159 * this.scale * 100) / 100; }
  label() { return "circ"; }
}
class Dot implements Shape {
  scale = 0;
  area() { return 0; }
  label() { return "dot"; }
}
type FnShape = { area: () => number; label: () => string; scale: number };
function fnShape(k: number): FnShape {
  return { area: () => k * 10, label: () => "fn" + k, scale: 1 };
}
const lit: Shape = {
  scale: 5,
  area() { return 7; },
  label() { return "lit"; },
};
const shapes: Shape[] = [new Sq(3), new Rect(2, 5), new Tri(), new BigTri(), new Circ(), new Dot(), lit, fnShape(4)];
let total = 0;
for (let round = 0; round < 3; round++) {
  for (const s of shapes) {
    total += s.area();
    if (round === 0) console.log(s.label(), s.area(), s.scale);
  }
}
console.log("total", total);
for (const s of shapes) s.scale = 3;
for (const s of shapes) s.scale += 1;
console.log(shapes.map((s) => s.label() + ":" + s.area() + ":" + s.scale).join(" "));
