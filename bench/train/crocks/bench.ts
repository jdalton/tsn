// crocks: algebraic data types: Maybe / Either / Result pipelines with safe / chain / alt, State and Reader monads,
// Pair, Assign / Sum monoids with mconcat, composeK and curry.
import Maybe from "crocks/Maybe/index.js";
import Either from "crocks/Either/index.js";
import State from "crocks/State/index.js";
import Pair from "crocks/Pair/index.js";
import Sum from "crocks/Sum/index.js";
import Max from "crocks/Max/index.js";
import mconcat from "crocks/helpers/mconcat.js";
import safe from "crocks/Maybe/safe.js";
import curry from "crocks/helpers/curry.js";
import compose from "crocks/helpers/compose.js";
import isNumber from "crocks/predicates/isNumber.js";
import propPath from "crocks/Maybe/propPath.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const { Just, Nothing } = Maybe as any; const { Left, Right } = Either as any;
const add = curry((a: number, b: number) => a + b);
const safeNum = safe(isNumber);
const half = (n: number) => (n % 2 == 0 ? Right(n / 2) : Left("odd " + n));
const step = (State as any).get().chain((s: number) => (State as any).put(s * 3 + 1).map(() => s));
let h = 109, justs = 0, rights = 0;
for (let i = 0; i < 20000; i++) {
  const v = rnd(4) == 0 ? word() : rnd(1000);
  const m = safeNum(v).map(add(1)).chain((n: number) => (n % 5 == 0 ? Nothing() : Just(n))).alt(Just(-1));
  if (m.option(-1) != -1) justs++;
  const e = Right(rnd(64)).chain(half).chain(half).map(add(100));
  e.either(() => 0, () => rights++);
  const st = step.chain(() => step).chain(() => step).runWith(rnd(10));
  const sums = mconcat(Sum, Array.from({ length: rnd(8) }, () => rnd(100))).valueOf() + mconcat(Max, [rnd(9), rnd(9)]).valueOf();
  const p = Pair(word(), rnd(9)).map(add(2)).bimap((s: string) => s.length, add(1));
  const pp = propPath(["a", "b", rnd(2)])({ a: { b: [word(), rnd(9)] } });
  const out = m.inspect() + e.inspect() + st.inspect() + sums + p.inspect() + pp.inspect() + compose(add(1), add(2))(i);
  h = hash(h, out);
  if (i % 2000 == 0) console.log(v, m.inspect(), e.inspect(), st.inspect(), sums, p.inspect(), pp.inspect());
}
console.log("justs", justs, "rights", rights, "hash", h);
