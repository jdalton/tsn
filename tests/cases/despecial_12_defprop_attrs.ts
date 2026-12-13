// Field attributes from Object.defineProperty(this, …) in a constructor hold for the whole class: non-enumerable fields leave
// JSON, writes to a non-writable field throw Node's TypeError naming the instance's class, also through a subclass or a parameter
// typed as the base class (the file is an ES module: strict); a writable non-enumerable field stays writable.
class Point {
  x: number;
  id!: number;
  tag!: string;
  constructor(x: number, id: number) {
    this.x = x;
    Object.defineProperty(this, "id", { value: id, writable: false, enumerable: true, configurable: false });
    Object.defineProperty(this, "tag", { value: "p" + id, writable: true, enumerable: false, configurable: true });
  }
}
class Point3 extends Point {
  z = 3;
}
const p = new Point(1, 7);
console.log(p.id, p.tag, JSON.stringify(p));
try {
  p.id = 9;
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
console.log(p.id);
p.tag = "q";
console.log(p.tag, JSON.stringify(p));
const q = new Point3(2, 8);
console.log(JSON.stringify(q));
try {
  q.id = 1;
} catch (e) {
  console.log((e as Error).message);
}
function setId(o: Point, v: number): void {
  o.id = v;
}
try {
  setId(q, 5);
} catch (e) {
  console.log(e instanceof TypeError, q.id);
}
export {};
