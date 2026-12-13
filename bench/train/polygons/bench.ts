// clipper-lib + polybooljs + simplify-js + poly2tri: polygon clipping and offsetting, boolean operations, polyline
// simplification and constrained Delaunay triangulation over generated polygons.
import ClipperNs from "clipper-lib";
import PolyBoolNs from "polybooljs";
import simplifyNs from "simplify-js";
import poly2triNs from "poly2tri";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ClipperLib: any = (ClipperNs as any).Clipper ? ClipperNs : (ClipperNs as any).default, PolyBool: any = (PolyBoolNs as any).union ? PolyBoolNs : (PolyBoolNs as any).default, simplify: any = (simplifyNs as any).default ?? simplifyNs, poly2tri: any = (poly2triNs as any).SweepContext ? poly2triNs : (poly2triNs as any).default;
function star(cx: number, cy: number, r: number, n: number): number[][] { const p: number[][] = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (0.55 + (rnd(45)) / 100); p.push([Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr)]); } return p; }
const area = (p: number[][]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
let h = 222, acc = 0, tris = 0;
for (let i = 0; i < 500; i++) {
  const A = star(500, 500, 300 + rnd(150), 12 + rnd(30)), B = star(600 + rnd(200), 450 + rnd(200), 250 + rnd(150), 10 + rnd(30));
  const toC = (p: number[][]) => p.map(q => ({ X: q[0], Y: q[1] }));
  let s = "";
  for (const ct of [ClipperLib.ClipType.ctIntersection, ClipperLib.ClipType.ctUnion, ClipperLib.ClipType.ctDifference, ClipperLib.ClipType.ctXor]) { const c = new ClipperLib.Clipper(), sol = new ClipperLib.Paths(); c.AddPath(toC(A), ClipperLib.PolyType.ptSubject, true); c.AddPath(toC(B), ClipperLib.PolyType.ptClip, true); c.Execute(ct, sol, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero); let ar = 0, n = 0; for (const p of sol) { ar += ClipperLib.Clipper.Area(p); n += p.length; } s += sol.length + ":" + n + ":" + Math.round(ar) + ";"; }
  const co = new ClipperLib.ClipperOffset(2, 0.25), off = new ClipperLib.Paths(); co.AddPath(toC(A), i % 2 ? ClipperLib.JoinType.jtRound : ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon); co.Execute(off, i % 3 == 0 ? -20 : 15); s += off.length + ":" + off.reduce((t: number, p: any) => t + p.length, 0) + ":" + Math.round(off.reduce((t: number, p: any) => t + ClipperLib.Clipper.Area(p), 0)) + ";";
  const cl = ClipperLib.Clipper.CleanPolygon(toC(A), 3), sp = ClipperLib.Clipper.SimplifyPolygon(toC(B), ClipperLib.PolyFillType.pftEvenOdd); s += cl.length + ":" + sp.length + ":" + ClipperLib.Clipper.PointInPolygon({ X: 500, Y: 500 }, toC(A)) + ";";
  const pa = { regions: [A], inverted: false }, pb = { regions: [B], inverted: false };
  for (const op of [PolyBool.union, PolyBool.intersect, PolyBool.difference, PolyBool.xor]) { const r = op(pa, pb); s += r.regions.length + ":" + r.regions.reduce((t: number, p: number[][]) => t + p.length, 0) + ":" + Math.round(Math.abs(r.regions.reduce((t: number, p: number[][]) => t + Math.abs(area(p)), 0))) + ";"; }
  const line = []; let y = 0; for (let k = 0; k < 400; k++) { y += rnd(21) - 10; line.push({ x: k * 3, y }); } const s1 = simplify(line, 1 + i % 6, i % 2 == 0), s2 = simplify(line, 4, false); s += s1.length + ":" + s2.length + ":" + s1[s1.length >> 1].x + ";";
  const n = 8 + rnd(20), contour: any[] = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = 300 + rnd(150); contour.push(new poly2tri.Point(Math.round(Math.cos(a) * rr) + 0.5 * (k % 2), Math.round(Math.sin(a) * rr))); } const ctx = new poly2tri.SweepContext(contour); const hole = [new poly2tri.Point(-40, -40.25), new poly2tri.Point(40.5, -40), new poly2tri.Point(40, 40.75), new poly2tri.Point(-40.25, 40)]; ctx.addHole(hole); for (let k = 0; k < 6; k++) ctx.addPoint(new poly2tri.Point(100 + k * 15 + 0.125, 60 + (k * 37) % 50 + 0.375)); ctx.triangulate(); const t = ctx.getTriangles(); tris += t.length; let ta = 0; for (const tr of t) { const [p, q, r] = tr.getPoints(); ta += Math.abs((q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y)) / 2; } s += t.length + ":" + Math.round(ta);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "tris", tris, "hash", h);
