// Rectangle module: extends the abstract shape base class, implementing area and perimeter using width and height, and additionally checks whether it is a square.
import { Shape } from "./shape.ts";

export class Rect extends Shape {
  width: number;
  height: number;

  constructor(width: number, height: number) {
    super("rect");
    this.width = width;
    this.height = height;
  }

  area(): number {
    return this.width * this.height;
  }

  perimeter(): number {
    return 2 * (this.width + this.height);
  }

  isSquare(): boolean {
    return this.width === this.height;
  }
}
