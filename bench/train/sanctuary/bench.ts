// sanctuary: the type-checked functional library (checkTypes on): Maybe / Either pipelines, S.pipe, S.map / S.chain /
// S.reduce over arrays and Maybes, parsing, sorting, show.
import S from "sanctuary";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const parseAge = S.pipe([S.parseInt(10), S.filter((n: number) => n >= 0 && n < 150)]);
const safeDiv = (a: number) => (b: number) => (b === 0 ? S.Left("div by zero") : S.Right(a / b));
let h = 107, justs = 0, rights = 0;
for (let i = 0; i < 500; i++) {
  const raw = rnd(5) == 0 ? word() : String(rnd(200) - 20);
  const m = parseAge(raw); if (S.isJust(m)) justs++;
  const e = S.chain(safeDiv(rnd(100)))(S.Right(rnd(5)));
  if (S.isRight(e)) rights++;
  const xs = Array.from({ length: 5 + rnd(10) }, () => rnd(100));
  const r = S.reduce(S.add)(0)(S.map(S.mult(2))(S.filter((x: number) => x % 3 != 0)(xs)));
  const sorted = S.sort(xs); const hd = S.head(sorted); const mx = S.fromMaybe(-1)(S.last(sorted));
  const words5 = S.words(word() + " " + word() + "  " + word());
  const out = S.show(m) + S.show(e) + r + S.show(hd) + mx + S.joinWith("-")(S.map(S.toUpper)(words5)) + S.show(S.value("x")({ x: rnd(9) }));
  h = hash(h, out);
  if (i % 50 == 0) console.log(raw, S.show(m), S.show(e), r, S.show(hd), mx, S.show(words5));
}
console.log(S.show(S.Pair(1)("a")), S.show(S.justs([S.Just(1), S.Nothing, S.Just(3)])), S.show(S.lefts([S.Left("x"), S.Right(2)])));
console.log("justs", justs, "rights", rights, "hash", h);
