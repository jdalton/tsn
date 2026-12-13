// quaternion: rotations on generated axes and angles — compose, normalise, rotate vectors, slerp, exp / log, powers,
// conversion to and from axis-angle, Euler angles and matrices, and parsing. (With the linear algebra of `numeric`: ../_fail/numeric)
import QuaternionNs from "quaternion";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Quaternion: any = (QuaternionNs as any).default ?? QuaternionNs;
const f = (x: number) => (Math.round(x * 1e6) / 1e6).toString();
let h = 249, acc = 0;
for (let i = 0; i < 36000; i++) {
  const q1 = Quaternion.fromAxisAngle([rnd(10) - 5, rnd(10) - 5, 1 + rnd(5)], rnd(628) / 100), q2 = Quaternion.fromEulerLogical(rnd(314) / 100, rnd(314) / 100, rnd(314) / 100, "ZXY"), q = q1.mul(q2).normalize(), v = q.rotateVector([1, 2, 3]), sl = q1.slerp(q2)(rnd(100) / 100), m = q.toMatrix(), back = Quaternion.fromMatrix(q.toMatrix(true));
  let s = v.map(f).join(",") + "|" + f(sl.w) + f(sl.x) + "|" + m.map(f).join(",").length + "|" + f(Math.abs(back.dot(q))) + "|" + q.inverse().mul(q).toString() + "|" + f(q1.add(q2).norm()) + "|" + f(q.exp().log().sub(q).norm() + 1) + "|" + q.conjugate().toVector().map(f).join(",") + "|" + q1.pow(3).equals(q1.mul(q1).mul(q1)) + "|" + new Quaternion("1+2i-3j+" + (i % 9) + "k").div(2).toString();
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
