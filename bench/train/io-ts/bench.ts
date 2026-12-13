// io-ts (on fp-ts): decode generated JSON values with codecs (type / partial / union / intersection / array / record /
// literal / refinement / branded / recursion), encode them back, and collect the validation error paths.
import * as t from "io-ts";
import { isRight, isLeft } from "fp-ts/lib/Either.js";
import { pipe } from "fp-ts/lib/function.js";
import * as E from "fp-ts/lib/Either.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
interface PositiveBrand { readonly Positive: unique symbol }
const Positive = t.brand(t.number, (n): n is t.Branded<number, PositiveBrand> => n > 0, "Positive");
const DateFromISO = new t.Type<Date, string, unknown>("DateFromISO", (u): u is Date => u instanceof Date, (u, c) => pipe(t.string.validate(u, c), E.chain(s => { const d = new Date(s); return Number.isNaN(d.getTime()) ? t.failure(u, c, "not a date") : t.success(d); })), a => a.toISOString());
const Address = t.intersection([t.type({ city: t.string, zip: t.refinement(t.string, s => /^\d{5}$/.test(s), "Zip") }), t.partial({ line2: t.string })]);
type Cat = { name: string; kids: Cat[] }; const Category: t.Type<Cat> = t.recursion("Category", () => t.type({ name: t.string, kids: t.array(Category) }));
const User = t.exact(t.intersection([t.type({ id: Positive, name: t.string, role: t.union([t.literal("admin"), t.literal("user"), t.literal("guest")]), created: DateFromISO, address: Address, tags: t.readonlyArray(t.string), prefs: t.record(t.string, t.union([t.boolean, t.number])) }), t.partial({ age: t.Int, manager: t.union([t.null, t.type({ id: Positive })]), cat: Category, pair: t.tuple([t.string, t.number]), kind: t.keyof({ a: null, b: null, c: null }) })]));
function cat(d: number): any { return { name: rnd(15) == 0 ? rnd(9) : word(), kids: d < 3 ? Array.from({ length: rnd(3) }, () => cat(d + 1)) : [] }; }
function rec(i: number): any { const r: any = { id: rnd(12) == 0 ? -i : i + 1, name: rnd(14) == 0 ? null : word(), role: ["admin", "user", "guest", "root"][rnd(4) % (rnd(5) ? 3 : 4)], created: rnd(10) == 0 ? "not a date" : new Date(Date.UTC(2020 + rnd(5), rnd(12), 1 + rnd(28))).toISOString(), address: { city: word(), zip: rnd(9) == 0 ? "12a45" : String(10000 + rnd(89999)) }, tags: rnd(12) == 0 ? [word(), 5] : [word(), word()], prefs: { dark: rnd(2) == 0, size: rnd(20), ...(rnd(15) == 0 ? { bad: "x" } : {}) }, extra: "dropped" };
  if (rnd(2)) r.age = rnd(8) == 0 ? 3.5 : rnd(90); if (rnd(3) == 0) r.manager = rnd(3) ? { id: 1 + rnd(99) } : null; if (rnd(3) == 0) r.cat = cat(0); if (rnd(4) == 0) r.pair = rnd(5) ? [word(), rnd(9)] : [1, 2]; if (rnd(4) == 0) r.kind = ["a", "b", "c", "z"][rnd(4)]; if (rnd(9) == 0) r.address.line2 = word(); return r; }
let h = 140, ok = 0, errs = 0;
for (let i = 0; i < 27000; i++) {
  const r = rec(i), d = User.decode(r);
  if (isRight(d)) { ok++; const back = User.encode(d.right); if (i % 4 == 0) h = hash(h, JSON.stringify(back)); if (!User.is(d.right)) errs += 1000; }
  else if (isLeft(d)) { errs += d.left.length; h = hash(h, d.left.map(e => e.context.map(c => c.key).filter(k => k.length > 0 && !/^\d+$/.test(k)).join(".") + (e.message ?? "")).sort().slice(0, 6).join("|")); }
}
console.log("ok", ok, "errors", errs, "hash", h, User.name.length);
