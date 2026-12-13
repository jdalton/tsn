// fp-ts: pipelines over generated data with Option, Either, Array / ReadonlyArray, Record, NonEmptyArray, Ord / Eq / Monoid
// instances, State and Reader, validation with accumulated errors, traverse / sequence, and the function helpers pipe / flow.
import { pipe, flow, identity } from "fp-ts/lib/function.js";
import * as O from "fp-ts/lib/Option.js";
import * as E from "fp-ts/lib/Either.js";
import * as A from "fp-ts/lib/Array.js";
import * as R from "fp-ts/lib/Record.js";
import * as NEA from "fp-ts/lib/NonEmptyArray.js";
import * as N from "fp-ts/lib/number.js";
import * as S from "fp-ts/lib/string.js";
import * as Ord from "fp-ts/lib/Ord.js";
import * as Eq from "fp-ts/lib/Eq.js";
import * as M from "fp-ts/lib/Monoid.js";
import * as St from "fp-ts/lib/State.js";
import * as Rd from "fp-ts/lib/Reader.js";
import * as Ap from "fp-ts/lib/Apply.js";
import * as Sg from "fp-ts/lib/Semigroup.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type User = { id: number; name: string; age: number; email: string; tags: string[] };
function user(i: number): User { return { id: i, name: word() + (rnd(5) == 0 ? "" : rnd(99)), age: rnd(110) - 5, email: rnd(6) == 0 ? word() : word() + "@" + word() + ".com", tags: [word(), word(), word()].slice(0, rnd(4)) }; }
const byAge = pipe(N.Ord, Ord.contramap((u: User) => u.age)), byName = pipe(S.Ord, Ord.contramap((u: User) => u.name));
const ordUser = M.concatAll(Ord.getMonoid<User>())([byAge, Ord.reverse(byName)]);
const eqUser = Eq.struct({ name: S.Eq, age: N.Eq });
const V = E.getApplicativeValidation(A.getSemigroup<string>());
const validate = (u: User): E.Either<string[], User> => pipe(Ap.sequenceT(V)(
  u.age >= 0 && u.age < 100 ? E.right(u.age) : E.left(["age " + u.age]), u.email.includes("@") ? E.right(u.email) : E.left(["email " + u.email]), /\d/.test(u.name) ? E.right(u.name) : E.left(["name"])), E.map(() => u));
const counter: St.State<number, number> = s => [s, s + 1];
const label = (p: string) => pipe(counter, St.map(n => p + "#" + n));
const greet = pipe(Rd.ask<{ greeting: string; n: number }>(), Rd.chain(env => Rd.of((u: User) => env.greeting + " " + u.name + "!".repeat(env.n))));
let h = 94, acc = 0, lefts = 0;
for (let i = 0; i < 2500; i++) {
  const users = A.makeBy(60, k => user(i * 100 + k));
  const parts = pipe(users, A.map(validate), A.separate); lefts += parts.left.length;
  const good = pipe(parts.right, A.sort(ordUser), A.uniq(eqUser));
  const groups = pipe(good, NEA.groupBy(u => u.tags[0] ?? "none"), R.map(g => pipe(g, NEA.map(u => u.age), NEA.concatAll(N.SemigroupSum))));
  const oldest = pipe(good, A.last, O.map(u => u.name), O.getOrElse(() => "nobody"));
  const firstTeen = pipe(good, A.findFirst(u => u.age >= 13 && u.age < 20), O.chain(u => O.fromNullable(u.tags[1])), O.fold(() => "-", identity));
  const names = pipe(users, A.filterMap(u => (u.tags.length > 1 ? O.some(u.name) : O.none)), A.chunksOf(7), A.map(c => c.join("+")), A.takeLeft(3));
  const all = pipe(users.slice(0, 8), A.traverse(O.Applicative)(u => (u.age > 0 ? O.some(u.age) : O.none)), O.map(A.reduce(0, (a, b) => a + b)), O.getOrElse(() => -1));
  const eith = pipe(users.slice(0, 5), E.traverseArray(u => (u.email.includes("@") ? E.right(u.id) : E.left("bad " + u.id))), E.fold(e => e, xs => String(xs.length)));
  const [labels, next] = pipe(["a", "b", "c"], A.traverse(St.Applicative)(label))(i);
  const stats = pipe(good, A.foldMap(M.struct({ n: N.MonoidSum, max: { concat: Math.max, empty: -Infinity } as M.Monoid<number>, min: Sg.min(N.Ord) as any as M.Monoid<number> }))((u: User) => ({ n: 1, max: u.age, min: u.age })) as any);
  const fmt = flow((u: User) => u.tags, A.map(S.toUpperCase), A.intercalate(S.Monoid)("/"));
  const zipped = pipe(A.zip(good, A.range(1, 5)), A.map(([u, k]) => greet({ greeting: "hi", n: k })(u)), A.partition(s => s.length % 2 == 0));
  acc += all + next + good.length + (Number.isFinite(stats.max) ? stats.max : 0) + stats.n;
  h = hash(h, oldest + firstTeen + names.join("|") + eith + labels.join(",") + pipe(groups, R.toArray, A.map(([k, v]) => k + v), A.sort(S.Ord)).join(";") + (good[0] ? fmt(good[0]) : "") + zipped.left.join("") + zipped.right.length + parts.left.slice(0, 2).map(e => e.join("&")).join("|"));
}
console.log("acc", acc, "lefts", lefts, "hash", h);
