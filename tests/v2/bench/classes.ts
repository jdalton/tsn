export {};
// classes: small immutable vectors made by methods (short-lived instances), mutable bodies updated through methods,
// a derived class overriding a method and calling super, getters, and method calls on instances kept in an array
class Vec {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  add(o: Vec): Vec {
    return new Vec(this.x + o.x, this.y + o.y);
  }
  scale(k: number): Vec {
    return new Vec(this.x * k, this.y * k);
  }
  dot(o: Vec): number {
    return this.x * o.x + this.y * o.y;
  }
  get len2(): number {
    return this.dot(this);
  }
}

class Body {
  pos: Vec;
  vel: Vec;
  mass: number;
  constructor(pos: Vec, vel: Vec, mass: number) {
    this.pos = pos;
    this.vel = vel;
    this.mass = mass;
  }
  step(dt: number): void {
    this.pos = this.pos.add(this.vel.scale(dt));
    if (this.pos.x < 0 || this.pos.x > 100) this.vel = new Vec(-this.vel.x, this.vel.y);
    if (this.pos.y < 0 || this.pos.y > 100) this.vel = new Vec(this.vel.x, -this.vel.y);
  }
  energy(): number {
    return 0.5 * this.mass * this.vel.len2;
  }
}

class Heavy extends Body {
  drag: number;
  constructor(pos: Vec, vel: Vec, mass: number, drag: number) {
    super(pos, vel, mass);
    this.drag = drag;
  }
  step(dt: number): void {
    super.step(dt);
    this.vel = this.vel.scale(1 - this.drag * dt);
  }
}

const bodies: Body[] = [];
for (let i = 0; i < 200; i++) {
  const p = new Vec((i * 37) % 100, (i * 61) % 100);
  const v = new Vec(((i * 13) % 7) - 3, ((i * 29) % 5) - 2);
  bodies.push(i % 4 === 0 ? new Heavy(p, v, 1 + (i % 3), 0.001) : new Body(p, v, 1 + (i % 5)));
}
let e = 0;
for (let t = 0; t < 2000; t++) {
  for (let i = 0; i < bodies.length; i++) bodies[i].step(0.01);
  if (t % 100 === 0) {
    let s = 0;
    for (let i = 0; i < bodies.length; i++) s += bodies[i].energy();
    e += s;
  }
}
let acc = new Vec(0, 0);
for (let i = 0; i < 1000000; i++) acc = acc.add(new Vec(i % 3, 1)).scale(0.5);
console.log("classes", e.toFixed(6), acc.x.toFixed(6), acc.y.toFixed(6));
