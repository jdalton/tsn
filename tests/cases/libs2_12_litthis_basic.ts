// A method using this inside an object literal: o.m(...) uses o as this; values of the same interface come from different literals
interface Shape {
  name: string;
  scale: number;
  area(k: number): number;
  describe(): string;
}
function square(side: number): Shape {
  return {
    name: "square",
    scale: side,
    area(k) {
      return this.scale * this.scale * k;
    },
    describe() {
      return this.name + ":" + this.area(1);
    },
  };
}
function circle(r: number): Shape {
  return {
    name: "circle",
    scale: r,
    area(k: number) {
      return Math.round(3.14159 * this.scale * this.scale * k * 100) / 100;
    },
    describe() {
      return `${this.name}(${this.scale}) -> ${this.area(2)}`;
    },
  };
}
const shapes: Shape[] = [square(3), circle(2), square(1.5)];
for (const s of shapes) {
  console.log(s.describe(), s.area(10));
}
// When a field changes, the method reads the new value
const s0 = shapes[0];
s0.scale = 10;
console.log(s0.describe());
s0.name = "big";
console.log(shapes[0].describe());
