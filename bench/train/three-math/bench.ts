// three (the math classes only, from three/src/math): vectors, matrices, quaternions, Euler angles, boxes, spheres,
// planes, rays, frustums, triangles and colours over generated values.
import { Vector3 } from "three/src/math/Vector3.js";
import { Vector2 } from "three/src/math/Vector2.js";
import { Matrix4 } from "three/src/math/Matrix4.js";
import { Matrix3 } from "three/src/math/Matrix3.js";
import { Quaternion } from "three/src/math/Quaternion.js";
import { Euler } from "three/src/math/Euler.js";
import { Box3 } from "three/src/math/Box3.js";
import { Sphere } from "three/src/math/Sphere.js";
import { Plane } from "three/src/math/Plane.js";
import { Ray } from "three/src/math/Ray.js";
import { Frustum } from "three/src/math/Frustum.js";
import { Triangle } from "three/src/math/Triangle.js";
import { Color } from "three/src/math/Color.js";
import { Spherical } from "three/src/math/Spherical.js";
import { Line3 } from "three/src/math/Line3.js";
import * as MathUtils from "three/src/math/MathUtils.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: number) => x.toFixed(5), v3 = () => new Vector3(rnd(2000) / 100 - 10, rnd(2000) / 100 - 10, rnd(2000) / 100 - 10), fv = (v: any) => f(v.x) + "," + f(v.y) + "," + f(v.z);
let h = 293, acc = 0;
for (let i = 0; i < 90000; i++) {
  const a = v3(), b = v3(), c = v3(), e = new Euler(rnd(628) / 100 - 3.14, rnd(314) / 100 - 1.57, rnd(628) / 100 - 3.14, ["XYZ", "YXZ", "ZXY", "ZYX", "YZX", "XZY"][i % 6] as any), q = new Quaternion().setFromEuler(e), q2 = new Quaternion().setFromAxisAngle(b.clone().normalize(), rnd(628) / 100);
  const m = new Matrix4().compose(a, q, new Vector3(1 + rnd(3), 1 + rnd(3), 1 + rnd(3))), inv = m.clone().invert(), view = new Matrix4().lookAt(a, b, new Vector3(0, 1, 0)), proj = new Matrix4().makePerspective(-1, 1, 1, -1, 1, 100), pv = proj.clone().multiply(view), pos = new Vector3(), rot = new Quaternion(), scl = new Vector3(); m.decompose(pos, rot, scl);
  const n3 = new Matrix3().getNormalMatrix(m), box = new Box3().setFromPoints([a, b, c]), sph = box.getBoundingSphere(new Sphere()), plane = new Plane().setFromCoplanarPoints(a, b, c), ray = new Ray(a, b.clone().sub(a).normalize()), tri = new Triangle(a, b, c), fr = new Frustum().setFromProjectionMatrix(pv), hit = ray.intersectBox(new Box3(new Vector3(-3, -3, -3), new Vector3(3, 3, 3)), new Vector3()), col = new Color().setHSL(rnd(1000) / 1000, 0.6, 0.4), hsl = { h: 0, s: 0, l: 0 }; col.getHSL(hsl);
  const s = fv(c.clone().applyMatrix4(m).applyMatrix4(inv)) + ":" + f(q.slerp(q2, 0.3).angleTo(q2)) + ":" + fv(a.clone().cross(b).projectOnPlane(c.clone().normalize())) + ":" + f(m.determinant()) + ":" + fv(scl) + ":" + f(rot.dot(q)) + ":" + fv(new Euler().setFromQuaternion(q2, "ZYX").toVector3 ? pos : pos) + ":" + f(n3.determinant()) + ":" + fv(box.getSize(new Vector3())) + ":" + f(sph.radius) + ":" + f(plane.distanceToPoint(new Vector3())) + ":" + (hit ? fv(hit) : "-") + ":" + f(tri.getArea()) + ":" + fv(tri.getBarycoord(a.clone().lerp(b, 0.5), new Vector3())) + ":" + fr.containsPoint(c) + fr.intersectsSphere(sph) + ":" + col.getHexString() + f(hsl.h) + ":" + f(new Spherical().setFromVector3(a).phi) + ":" + fv(new Line3(a, b).closestPointToPoint(c, true, new Vector3())) + ":" + f(MathUtils.smoothstep(i % 100, 0, 100)) + f(MathUtils.euclideanModulo(-i, 7)) + ":" + f(new Vector2(a.x, a.y).rotateAround(new Vector2(b.x, b.y), 1).angle()) + ":" + f(ray.distanceSqToSegment(b, c));
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
