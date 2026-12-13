// simplex-noise + cannon-es + matter-js: seeded 2D / 3D / 4D noise fields and fractal sums; a rigid-body 3D world (boxes and
// spheres falling on a plane, contacts, constraints) and a 2D world (stacks, circles, constraints) stepped with a fixed timestep.
import { createNoise2D, createNoise3D, createNoise4D } from "simplex-noise";
import * as CANNON from "cannon-es";
import MatterPkg from "matter-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Matter: any = MatterPkg;
let s0 = 99; const rs = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296; };
const n2 = createNoise2D(rs), n3 = createNoise3D(rs), n4 = createNoise4D(rs);
let h = 165, acc = 0, sum = 0;
for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) { let v = 0, amp = 1, f = 0.01; for (let o = 0; o < 4; o++) { v += n2(x * f, y * f) * amp; amp *= 0.5; f *= 2; } sum += v; if ((x + y * 400) % 997 == 0) h = hash(h, v.toFixed(6) + n3(x * 0.05, y * 0.05, 0.5).toFixed(6) + n4(x * 0.02, y * 0.02, 1, 2).toFixed(6)); }
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) }); world.broadphase = new CANNON.SAPBroadphase(world); (world.solver as any).iterations = 8; world.allowSleep = true;
const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);
const bodies: CANNON.Body[] = []; let contacts = 0; world.addEventListener("beginContact", () => { contacts++; });
for (let i = 0; i < 120; i++) { const b = new CANNON.Body({ mass: 1 + rnd(5), shape: i % 3 == 0 ? new CANNON.Sphere(0.3 + rnd(5) / 10) : new CANNON.Box(new CANNON.Vec3(0.3 + rnd(4) / 10, 0.3, 0.3 + rnd(4) / 10)), position: new CANNON.Vec3((rnd(100) - 50) / 20, 2 + i * 0.7, (rnd(100) - 50) / 20), linearDamping: 0.05, sleepSpeedLimit: 0.2 }); b.angularVelocity.set(rnd(5), rnd(5), rnd(5)); world.addBody(b); bodies.push(b); if (i > 0 && i % 10 == 0) world.addConstraint(new CANNON.DistanceConstraint(b, bodies[i - 1], 1.5)); if (i % 17 == 1) world.addConstraint(new CANNON.PointToPointConstraint(b, new CANNON.Vec3(0.3, 0, 0), bodies[i - 1], new CANNON.Vec3(-0.3, 0, 0))); }
for (let t = 0; t < 400; t++) { world.step(1 / 60); if (t % 100 == 99) { let e = 0, sl = 0; for (const b of bodies) { e += b.position.y + b.velocity.length(); if (b.sleepState == CANNON.Body.SLEEPING) sl++; } h = hash(h, e.toFixed(4) + ":" + sl + ":" + world.contacts.length + ":" + bodies[3].quaternion.w.toFixed(5)); } }
const ray = new CANNON.RaycastResult(); world.raycastClosest(new CANNON.Vec3(0, 20, 0), new CANNON.Vec3(0, -1, 0), {}, ray); acc += contacts + (ray.hasHit ? 1 : 0);
const { Engine, Bodies, Composite, Composites, Constraint, Body, Query, Events } = Matter;
Matter.Common._seed = 12345; const engine = Engine.create({ enableSleeping: true }); let collisions = 0; Events.on(engine, "collisionStart", (ev: any) => { collisions += ev.pairs.length; });
const stack = Composites.stack(100, 50, 8, 7, 2, 2, (x: number, y: number) => (rnd(3) == 0 ? Bodies.circle(x, y, 10 + rnd(10), { restitution: 0.6 }) : rnd(2) ? Bodies.rectangle(x, y, 20 + rnd(20), 20 + rnd(20), { friction: 0.3 }) : Bodies.polygon(x, y, 3 + rnd(5), 14)));
const chain = Composites.chain(Composites.stack(500, 50, 6, 1, 5, 5, (x: number, y: number) => Bodies.rectangle(x, y, 40, 12)), 0.5, 0, -0.5, 0, { stiffness: 0.8 });
Composite.add(engine.world, [stack, chain, Bodies.rectangle(400, 610, 810, 60, { isStatic: true }), Bodies.rectangle(0, 300, 60, 600, { isStatic: true }), Bodies.rectangle(800, 300, 60, 600, { isStatic: true }), Constraint.create({ pointA: { x: 500, y: 40 }, bodyB: chain.bodies[0], pointB: { x: -20, y: 0 }, stiffness: 0.9 })]);
for (let t = 0; t < 500; t++) { if (t == 60) Body.applyForce(stack.bodies[5], stack.bodies[5].position, { x: 0.05, y: -0.08 }); Engine.update(engine, 1000 / 60); if (t % 55 == 54) { let e = 0, sl = 0; for (const b of Composite.allBodies(engine.world)) { e += b.position.x + b.position.y + b.angle; if (b.isSleeping) sl++; } h = hash(h, e.toFixed(3) + ":" + sl + ":" + engine.pairs.list.length); } }
acc += collisions + Query.region(Composite.allBodies(engine.world), { min: { x: 0, y: 400 }, max: { x: 800, y: 600 } }).length + Query.ray(Composite.allBodies(engine.world), { x: 0, y: 500 }, { x: 800, y: 560 }).length;
console.log("noise", sum.toFixed(6), "acc", acc, "hash", h);
