// gl-matrix: a scene-graph update loop: model / view / projection matrices, quaternion rotations and slerp, vector transforms,
// normal matrices, frustum-style tests and 2D affine matrices over generated nodes.
import { mat4, mat3, mat2d, vec3, vec4, vec2, quat } from "gl-matrix";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const N = 2000;
const pos: any[] = [], rot: any[] = [], scl: any[] = [], world: any[] = [];
for (let i = 0; i < N; i++) { pos.push(vec3.fromValues(rnd(200) - 100, rnd(200) - 100, rnd(200) - 100)); rot.push(quat.fromEuler(quat.create(), rnd(360), rnd(360), rnd(360))); scl.push(vec3.fromValues(1 + rnd(3), 1 + rnd(3), 1 + rnd(3))); world.push(mat4.create()); }
const proj = mat4.perspective(mat4.create(), Math.PI / 3, 16 / 9, 0.1, 1000), view = mat4.create(), vp = mat4.create(), mvp = mat4.create(), inv = mat4.create(), nrm = mat3.create();
const eye = vec3.create(), tmp = vec3.create(), tmp4 = vec4.create(), q = quat.create(), spin = quat.create(), axis = vec3.normalize(vec3.create(), [1, 2, 3]);
let visible = 0, acc = 0, h = 54;
for (let frame = 0; frame < 400; frame++) {
  const t = frame / 400;
  vec3.set(eye, Math.cos(t * 6.28) * 150, 40, Math.sin(t * 6.28) * 150);
  mat4.lookAt(view, eye, [0, 0, 0], [0, 1, 0]); mat4.multiply(vp, proj, view);
  quat.setAxisAngle(spin, axis, t * 3);
  for (let i = 0; i < N; i++) {
    quat.slerp(q, rot[i], spin, (i % 10) / 10); quat.normalize(q, q);
    mat4.fromRotationTranslationScale(world[i], q, pos[i], scl[i]);
    if (i % 4 == 0 && i > 0) mat4.multiply(world[i], world[i - 1], world[i]);
    mat4.multiply(mvp, vp, world[i]);
    vec4.transformMat4(tmp4, [0, 0, 0, 1], mvp);
    const w = tmp4[3]; if (w > 0 && Math.abs(tmp4[0]) < w && Math.abs(tmp4[1]) < w && tmp4[2] < w) visible++;
    if (i % 16 == 0) { if (mat4.invert(inv, world[i])) { mat3.normalFromMat4(nrm, world[i]); vec3.transformMat3(tmp, axis, nrm); vec3.normalize(tmp, tmp); acc += vec3.dot(tmp, axis) + mat4.determinant(inv) * 1e-3 + vec3.length(vec3.cross(tmp, tmp, eye)) * 1e-3 + vec3.angle(axis, eye); } }
  }
  const m = mat2d.create(); mat2d.translate(m, m, [frame, 2]); mat2d.rotate(m, m, t); mat2d.scale(m, m, [2, 0.5]);
  const p = vec2.transformMat2d(vec2.create(), [3, 4], m); acc += vec2.distance(p, [0, 0]) + vec2.len(vec2.lerp(vec2.create(), p, [1, 1], t));
  h = hash(h, mat4.str(world[frame]).slice(0, 80) + quat.str(q) + vec3.str(mat4.getTranslation(tmp, world[N - 1 - frame])) + mat4.exactEquals(view, view) + mat4.equals(vp, mvp));
}
console.log("visible", visible, "acc", Math.round(acc * 1000) / 1000, "hash", h);
