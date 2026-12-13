// p2-es: a 2D rigid-body world with circles, boxes, capsules, convex polygons, a plane, springs and constraints,
// stepped at a fixed time step; contact, ray-cast and sleep bookkeeping are part of the result.
import * as p2 from "p2-es";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 291, contacts = 0;
for (let round = 0; round < 3; round++) {
  const world = new p2.World({ gravity: [0, -9.81] }); world.sleepMode = p2.World.BODY_SLEEPING; world.defaultContactMaterial.restitution = 0.3; world.defaultContactMaterial.friction = 0.4;
  const ground = new p2.Body({ mass: 0 }); ground.addShape(new p2.Plane()); world.addBody(ground); const wallL = new p2.Body({ mass: 0, position: [-12, 0], angle: -Math.PI / 2 }); wallL.addShape(new p2.Plane()); world.addBody(wallL); const wallR = new p2.Body({ mass: 0, position: [12, 0], angle: Math.PI / 2 }); wallR.addShape(new p2.Plane()); world.addBody(wallR);
  const bodies: any[] = [];
  for (let i = 0; i < 70; i++) { const b = new p2.Body({ mass: 1 + rnd(5), position: [rnd(200) / 10 - 10, 2 + rnd(300) / 10], angle: rnd(628) / 100, angularVelocity: rnd(10) - 5, velocity: [rnd(10) - 5, 0] }), k = i % 4; b.addShape(k == 0 ? new p2.Circle({ radius: 0.3 + rnd(5) / 10 }) : k == 1 ? new p2.Box({ width: 0.5 + rnd(10) / 10, height: 0.4 + rnd(6) / 10 }) : k == 2 ? new p2.Capsule({ length: 0.6 + rnd(5) / 10, radius: 0.2 }) : new p2.Convex({ vertices: [[-0.5, -0.4], [0.5, -0.4], [0.7, 0.2], [0, 0.6], [-0.6, 0.3]] })); world.addBody(b); bodies.push(b); }
  for (let i = 0; i + 1 < 20; i += 2) { world.addSpring(new p2.LinearSpring(bodies[i], bodies[i + 1], { restLength: 1.5, stiffness: 40, damping: 2 })); if (i % 4 == 0) world.addConstraint(new p2.DistanceConstraint(bodies[i + 20], bodies[i + 21], { distance: 2 })); else world.addConstraint(new p2.RevoluteConstraint(bodies[i + 20], bodies[i + 21], { worldPivot: [bodies[i + 20].position[0], bodies[i + 20].position[1]] })); }
  world.on("beginContact", () => { contacts++; });
  const ray = new p2.Ray({ mode: p2.Ray.CLOSEST, from: [-11, 1], to: [11, 1.5] }), result = new p2.RaycastResult();
  for (let step = 0; step < 700; step++) {
    world.step(1 / 60); if (step % 60 == 0) bodies[rnd(bodies.length)].applyImpulse([rnd(20) - 10, rnd(30)]);
    if (step % 30 == 0) { result.reset(); ray.update(); world.raycast(result, ray); let s = step + ":" + world.narrowphase.contactEquations.length + ":" + (result.hasHit() ? result.getHitDistance(ray).toFixed(6) : "-") + ":" + bodies.filter(b => b.sleepState == p2.Body.SLEEPING).length; for (let i = 0; i < bodies.length; i += 7) s += "," + bodies[i].position[0].toFixed(6) + "/" + bodies[i].position[1].toFixed(6) + "/" + bodies[i].angle.toFixed(5); h = hash(h, s); }
  }
}
console.log("contacts", contacts, "hash", h);
