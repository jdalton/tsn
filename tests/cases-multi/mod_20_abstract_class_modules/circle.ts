// Circle module: extends the abstract shape base class, implementing the concrete area and perimeter calculations using the radius.
import { Shape } from "./shape.ts";

export class Circle extends Shape {
  radius: number;

  constructor(radius: number) {
    super("circle");
    this.radius = radius;
  }

  area(): number {
    return Math.round(Math.PI * this.radius * this.radius * 100) / 100;
  }

  perimeter(): number {
    return Math.round(2 * Math.PI * this.radius * 100) / 100;
  }
}
