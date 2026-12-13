// Shape abstract base class module: declares abstract area and perimeter methods, and provides unified name and display logic.
export abstract class Shape {
  name: string;

  constructor(name: string) {
    this.name = name;
  }

  abstract area(): number;
  abstract perimeter(): number;

  label(): string {
    return this.name + " 面积 " + this.area() + " 周长 " + this.perimeter();
  }
}
