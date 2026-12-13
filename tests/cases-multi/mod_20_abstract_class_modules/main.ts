// Tests cross-file abstract classes: the abstract base class declares area/perimeter, the circle and rectangle subclasses implement them, and main aggregates them uniformly.
import { Shape } from "./shape.ts";
import { Circle } from "./circle.ts";
import { Rect } from "./rect.ts";

const shapes: Shape[] = [
  new Circle(3),
  new Rect(4, 5),
  new Circle(7.5),
  new Rect(6, 6),
  new Rect(2, 9),
];

let areaSum = 0;
let perimeterSum = 0;
let circles = 0;
let rects = 0;
let squares = 0;
let largestIndex = 0;

for (let i = 0; i < shapes.length; i++) {
  const shape = shapes[i];
  const area = shape.area();
  const perimeter = shape.perimeter();
  areaSum += area;
  perimeterSum += perimeter;
  if (shape instanceof Circle) {
    circles += 1;
  }
  if (shape instanceof Rect) {
    rects += 1;
    if (shape.isSquare()) squares += 1;
  }
  if (area > shapes[largestIndex].area()) largestIndex = i;
  console.log(shape.label(), "序号", i);
}

console.log("形状数", shapes.length, "圆", circles, "矩形", rects, "其中正方形", squares);
console.log("面积合计", Math.round(areaSum * 100) / 100);
console.log("周长合计", Math.round(perimeterSum * 100) / 100);
console.log("平均面积", Math.round((areaSum / shapes.length) * 100) / 100);
console.log("最大面积形状", shapes[largestIndex].name, shapes[largestIndex].area());

const square = new Rect(5, 5);
const nonSquare = new Rect(5, 8);
console.log("5x5 是正方形", square.isSquare(), "面积", square.area(), "周长", square.perimeter());
console.log("5x8 是正方形", nonSquare.isSquare(), "面积", nonSquare.area());
