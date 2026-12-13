// svgpath + himalaya + bezier-js: transform generated SVG path strings (matrix, rotate, scale, abs / rel, arcs to curves,
// rounding), parse generated HTML / SVG markup to a JSON tree and print it back, and measure / split / offset Bézier curves.
import svgpath from "svgpath";
import { parse as hparse, stringify as hstringify, parseDefaults } from "himalaya";
import { Bezier } from "bezier-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const n1 = () => (rnd(4000) - 2000) / 10;
function pathStr(): string { let s = "M" + n1() + " " + n1(); const n = 3 + rnd(12); for (let i = 0; i < n; i++) { switch (rnd(10)) { case 0: s += "L" + n1() + "," + n1(); break; case 1: s += "h" + n1() + "v" + n1(); break; case 2: s += "C" + n1() + " " + n1() + " " + n1() + " " + n1() + " " + n1() + " " + n1(); break; case 3: s += "s" + n1() + " " + n1() + " " + n1() + " " + n1(); break; case 4: s += "Q" + n1() + " " + n1() + " " + n1() + " " + n1() + "T" + n1() + " " + n1(); break; case 5: s += "a" + (1 + rnd(90)) + " " + (1 + rnd(90)) + " " + rnd(360) + " " + rnd(2) + " " + rnd(2) + " " + n1() + " " + n1(); break; case 6: s += "l" + n1() + " " + n1() + " " + n1() + " " + n1(); break; case 7: s += "z m" + n1() + " " + n1(); break; default: s += "L" + n1() + " " + n1() + "H" + n1() + "V" + n1(); } } return s + (rnd(2) ? "Z" : ""); }
function markup(d: number): string { let s = ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) s += d < 3 && rnd(2) ? "<g id=\"g" + rnd(999) + "\" class='" + word() + " " + word() + "' transform=\"translate(" + rnd(99) + ")\">" + markup(d + 1) + "</g>" : rnd(3) == 0 ? "<path d=\"" + pathStr().slice(0, 60) + "\" fill=none stroke-width=2 />" : rnd(3) == 0 ? "<text x=1>" + word() + " &amp; <tspan>" + word() + "</tspan></text><!-- " + word() + " -->" : "<circle cx=\"" + rnd(99) + "\" r=5 hidden></circle><br>"; return s; }
function count(ns: any[]): number { let c = 0; for (const x of ns) { c++; if (x.children) c += count(x.children); } return c; }
let h = 164, bytes = 0, nodes = 0, acc = 0;
for (let i = 0; i < 700; i++) {
  const p = pathStr();
  const a = svgpath(p).abs().round(2).toString(), b = svgpath(p).scale(1.5, 0.5).rotate(30 + i % 300, 10, 10).translate(5, -5).rel().round(1).toString(), c = svgpath(p).unarc().unshort().matrix([1, 0.2, -0.3, 1, 10, 20]).skewX(10).round(3).toString();
  let segs = 0; svgpath(p).iterate((s: any[], _idx: number, x: number, y: number) => { segs++; acc += s.length + (Math.round(x + y) & 3); }).transform("scale(2) rotate(15)").toString();
  bytes += a.length + b.length + c.length; h = hash(hash(hash(h, a), b), c + segs + (svgpath("M0 0 L1 x").err ? "E" : ""));
  if (i % 5 == 0) { const src = "<!DOCTYPE html><svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\">" + markup(0) + "</svg><script>if (a < b) { x(\"</b>\"); }</script>", tree = hparse(src, i % 10 == 0 ? { ...parseDefaults, includePositions: true } as any : parseDefaults), out = hstringify(hparse(src)); nodes += count(tree); bytes += out.length; h = hash(h, out + JSON.stringify(tree).length); }
  if (i % 3 == 0) { const cb = new Bezier(n1(), n1(), n1(), n1(), n1(), n1(), n1(), n1()), qb = new Bezier(n1(), n1(), n1(), n1(), n1(), n1()), t = rnd(100) / 100, pt = cb.get(t), bb = cb.bbox(), sp = cb.split(t), pr = cb.project({ x: n1(), y: n1() });
    h = hash(h, cb.length().toFixed(3) + pt.x.toFixed(3) + cb.derivative(t).y.toFixed(3) + cb.normal(t).x.toFixed(5) + bb.x.min.toFixed(2) + bb.y.max.toFixed(2) + sp.left.points[3].x.toFixed(3) + cb.extrema().values.length + cb.inflections().length + pr.d!.toFixed(3) + cb.getLUT(8).length + cb.reduce().length + qb.raise().points.length + qb.intersects(cb, 2).length + cb.curvature(t).k.toFixed(6) + (cb.offset(5) as any[]).length + cb.toSVG().length + cb.arcs(1).length); }
}
console.log("bytes", bytes, "nodes", nodes, "acc", acc, "hash", h);
