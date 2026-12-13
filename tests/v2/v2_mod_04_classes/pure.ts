export class Point {
  constructor(public x: number, public y: number) {}
  add(o: Point): Point { return new Point(this.x + o.x, this.y + o.y); }
  static origin(): Point { return new Point(0, 0); }
}
export class Point3 extends Point {
  z = 0;
  constructor(x: number, y: number, z: number) { super(x, y); this.z = z; }
  get norm1(): number { return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z); }
}
export const P = Point;
