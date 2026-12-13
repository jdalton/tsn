export {};
function Point(this: any, x: number, y: number) {
  this.x = x;
  this.y = y;
}
Point.prototype.norm = function (this: any) { return this.x * this.x + this.y * this.y; };
const p = new (Point as any)(3, -4);
console.log(p, p.x, p.y, p.norm(), p instanceof (Point as any), ({}) instanceof (Point as any));
console.log(Point.prototype.constructor === Point, "x" in p, "norm" in p, "z" in p, "constructor" in p);
function Tagged(this: any) { this.nt = new.target === Tagged; }
console.log(new (Tagged as any)().nt);
function Ret(this: any) { this.a = 1; return { b: 2 }; }
function RetPrim(this: any) { this.a = 1; return 5; }
console.log(new (Ret as any)(), new (RetPrim as any)());
const Anon = function (this: any, v: number) { this.v = v; };
console.log(new (Anon as any)(7), Anon);
// `this` in arrows: captured from the enclosing function
const counter = {
  n: 0,
  start() {
    const inc = () => { this.n++; return () => this.n * 10; };
    inc(); inc();
    return inc()();
  },
};
console.log(counter.start(), counter.n);
function Outer(this: any) {
  this.items = [1, 2, 3];
  this.total = 0;
  this.items.forEach((x: number) => { this.total += x; });
}
console.log(new (Outer as any)());
const top = () => this;
console.log(top());
