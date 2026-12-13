export class Shape {
  static count = 0;
  static readonly kind = "shape";
  constructor(public name: string) { Shape.count++; }
  area(): number { return 0; }
  get label(): string { return `${this.name}:${this.area()}`; }
  static make(n: string): Shape { return new Shape(n); }
  toString(): string { return "Shape(" + this.name + ")"; }
}
export class Square extends Shape {
  constructor(public side: number) { super("square"); }
  override area(): number { return this.side * this.side; }
  set size(v: number) { this.side = v; }
}
export class Empty {}
export const Alias = Square;
export const DEFAULTS = { shape: Square, sides: [4] };
const Inner = class Named { who(): string { return typeof Named + ":" + Named.name; } };
export const inner = new Inner(); // a `new` at top level: this module is not static
