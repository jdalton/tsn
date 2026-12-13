// planck (Box2D port): rigid-body worlds stepped with a fixed time step — stacked boxes, circles and polygons falling on
// static ground, revolute and distance joints, contact listeners, AABB queries and ray casts.
import * as planckNs from "planck";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const pl: any = (planckNs as any).World ? planckNs : (planckNs as any).default;
const f = (x: number) => Math.round(x * 1e4) / 1e4;
let h = 228, contacts = 0, awake = 0;
for (let w = 0; w < 5; w++) {
  const world = new pl.World({ gravity: pl.Vec2(0, -10) }), ground = world.createBody(); ground.createFixture(pl.Edge(pl.Vec2(-40, 0), pl.Vec2(40, 0)), { friction: 0.6 }); ground.createFixture(pl.Edge(pl.Vec2(-40, 0), pl.Vec2(-40, 30))); ground.createFixture(pl.Edge(pl.Vec2(40, 0), pl.Vec2(40, 30)));
  const bodies: any[] = [];
  for (let i = 0; i < 90; i++) { const b = world.createDynamicBody({ position: pl.Vec2(rnd(600) / 10 - 30, 2 + rnd(300) / 10), angle: rnd(628) / 100, bullet: i % 30 == 0 }); const k = i % 3; if (k == 0) b.createFixture(pl.Box(0.3 + rnd(10) / 10, 0.3 + rnd(10) / 10), { density: 1, friction: 0.3 }); else if (k == 1) b.createFixture(pl.Circle(0.3 + rnd(8) / 10), { density: 0.8, restitution: 0.4 }); else b.createFixture(pl.Polygon([pl.Vec2(-0.6, -0.4), pl.Vec2(0.7, -0.5), pl.Vec2(0.4, 0.6), pl.Vec2(-0.3, 0.5)]), { density: 1.2, friction: 0.5 }); bodies.push(b); }
  for (let i = 0; i + 1 < 20; i += 2) { if (i % 4 == 0) world.createJoint(pl.RevoluteJoint({ enableLimit: i % 8 == 0, lowerAngle: -0.5, upperAngle: 0.5 }, bodies[i], bodies[i + 1], bodies[i].getPosition())); else world.createJoint(pl.DistanceJoint({ frequencyHz: 4, dampingRatio: 0.5 }, bodies[i], bodies[i + 1], bodies[i].getPosition(), bodies[i + 1].getPosition())); }
  let begin = 0, impulse = 0; world.on("begin-contact", () => { begin++; }); world.on("post-solve", (_c: any, imp: any) => { impulse += imp.normalImpulses[0]; });
  for (let step = 0; step < 240; step++) { world.step(1 / 60, 8, 3); if (step % 60 == 59) { let n = 0; world.queryAABB(pl.AABB(pl.Vec2(-10, 0), pl.Vec2(10, 6)), () => { n++; return true; }); let hit = -1; world.rayCast(pl.Vec2(-39, 1 + w), pl.Vec2(39, 1.5), (_f: any, _p: any, _n: any, frac: number) => { hit = frac; return frac; }); let s = n + ":" + f(hit) + ":" + world.getContactCount() + ":" + world.getBodyCount(); for (let i = 0; i < bodies.length; i += 9) { const p = bodies[i].getPosition(), v = bodies[i].getLinearVelocity(); s += ";" + f(p.x) + "," + f(p.y) + "," + f(bodies[i].getAngle()) + "," + f(v.y); } h = hash(h, s); } }
  contacts += begin; for (const b of bodies) if (b.isAwake()) awake++; h = hash(h, begin + ":" + f(impulse));
}
console.log("contacts", contacts, "awake", awake, "hash", h);
