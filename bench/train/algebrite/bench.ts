// nerdamer + algebrite: computer algebra over generated polynomials and expressions — expand, factor, differentiate,
// integrate, solve, substitute and evaluate, printing the symbolic results.
import nerdamerNs from "nerdamer";
import AlgebriteNs from "algebrite";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const nerdamer: any = (nerdamerNs as any).default ?? nerdamerNs, Algebrite: any = (AlgebriteNs as any).run ? AlgebriteNs : (AlgebriteNs as any).default;
const poly = (deg: number) => { let s = ""; for (let d = deg; d >= 0; d--) { const c = rnd(9) - 4; if (!c) continue; s += (s && c > 0 ? "+" : "") + c + (d ? "*x" + (d > 1 ? "^" + d : "") : ""); } return s || "x"; };
let h = 243, acc = 0;
for (let i = 0; i < 110; i++) {
  const p = poly(2 + rnd(3)), q = poly(1 + rnd(2)), a = 1 + rnd(6), b = 1 + rnd(9); let s = "";
  s += nerdamer("expand((" + p + ")*(" + q + "))").toString() + "|" + nerdamer("diff(" + p + "*sin(x), x)").toString() + "|" + nerdamer("integrate(" + q + "+cos(" + a + "*x), x)").toString() + "|" + nerdamer("factor(x^2-" + (a * a) + ")").toString() + "|" + nerdamer.solve("x^2-" + (a + b) + "*x+" + (a * b), "x").toString() + "|" + nerdamer(p, { x: a }).evaluate().text() + "|" + nerdamer("simplify((x^2-" + (b * b) + ")/(x-" + b + "))").toString() + "|" + nerdamer("(" + p + ")+y*" + b).sub("y", "z^2").toTeX().length;
  if (i % 40 == 0) s += "#" + Algebrite.run("expand((" + p + ")*(" + q + "))") + "|" + Algebrite.run("d(" + p + "*sin(x),x)") + "|" + Algebrite.run("integral(" + q + ")") + "|" + Algebrite.run("factor(x^2-" + (a * a) + ")") + "|" + Algebrite.run("roots(x^2-" + (a + b) + "*x+" + (a * b) + ")") + "|" + Algebrite.run("factor(" + (1000 + rnd(1e6)) + ")") + "|" + Algebrite.run("det([[" + a + ",x],[" + b + ",x^2]])") + "|" + Algebrite.run("taylor(cos(" + a + "*x),x,6)") + "|" + Algebrite.run(a + "/" + (b + 1) + "+1/" + (3 + i % 7)) + "|" + Algebrite.run("simplify(sin(x)^2+cos(x)^2+" + a + ")");
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
