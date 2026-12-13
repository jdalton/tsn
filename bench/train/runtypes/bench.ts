// runtypes: runtime type validation — records, unions, tuples, literals, constraints, branded and recursive types
// checked against generated values, with the failure details.
import * as R from "runtypes";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const T: any = (R as any).Object ? R : (R as any).default, Rec: any = T.Object ?? T.Record;
const Id = T.Number.withConstraint((n: number) => (Number.isInteger(n) && n > 0) || "positive integer expected"), Name = T.String.withConstraint((s: string) => s.length >= 3 || "too short").withBrand("Name");
const Address = Rec({ street: T.String, zip: T.String.withConstraint((s: string) => /^\d{5}$/.test(s)), geo: T.Tuple(T.Number, T.Number).optional() });
const Shape = T.Union(Rec({ kind: T.Literal("circle"), r: T.Number }), Rec({ kind: T.Literal("rect"), w: T.Number, h: T.Number }), Rec({ kind: T.Literal("poly"), pts: T.Array(T.Tuple(T.Number, T.Number)) }));
const User = Rec({ id: Id, name: Name, email: T.String.optional(), tags: T.Array(T.String), address: Address, shape: Shape, role: T.Union(T.Literal("admin"), T.Literal("user"), T.Literal("guest")), meta: T.Record ? T.Record(T.String, T.Union(T.String, T.Number, T.Boolean)) : T.Unknown, active: T.Boolean, score: T.Union(T.Number, T.Null) });
const Tree: any = T.Lazy(() => Rec({ value: T.Number, children: T.Array(Tree) }));
const bad = () => rnd(9) == 0;
function user(i: number): any { const k = rnd(3); return { id: bad() ? -i : i + 1, name: bad() ? "x" : word() + word(), email: rnd(2) ? word() + "@x.org" : undefined, tags: bad() ? [1, 2] : [word(), word()], address: { street: word() + " st", zip: bad() ? "abc" : String(10000 + rnd(89999)), geo: rnd(2) ? [rnd(90), rnd(180)] : undefined }, shape: k == 0 ? { kind: "circle", r: bad() ? "big" : rnd(9) } : k == 1 ? { kind: "rect", w: rnd(9), h: rnd(9) } : { kind: bad() ? "blob" : "poly", pts: [[0, 0], [rnd(9), rnd(9)], [1, bad() ? "y" : 2]] }, role: bad() ? "root" : ["admin", "user", "guest"][rnd(3)], meta: { a: word(), b: rnd(9), c: bad() ? null : true }, active: rnd(2) == 0, score: rnd(3) ? rnd(100) : null }; }
function tree(d: number): any { return { value: d > 2 && bad() ? "leaf" : rnd(99), children: d > 3 ? [] : Array.from({ length: rnd(3) }, () => tree(d + 1)) }; }
let h = 251, ok = 0, fail = 0;
for (let i = 0; i < 7000; i++) {
  const u = user(i); if (u.email === undefined) delete u.email; if (u.address.geo === undefined) delete u.address.geo; const r = User.validate ? User.validate(u) : User.inspect(u); let s = "";
  if (r.success) { ok++; s = "ok" + (User.guard(u) ? 1 : 0); } else { fail++; s = r.code + ":" + r.message.length + r.message.slice(-100) + ":" + JSON.stringify(r.details ?? null).length; }
  if (i % 3 == 0) { const t = tree(0), tr = Tree.validate ? Tree.validate(t) : Tree.inspect(t); s += "|" + tr.success + (tr.success ? "" : tr.message.slice(0, 60)); try { Shape.check(u.shape); s += "|shape"; } catch (e) { s += "|" + (e as Error).name; } s += "|" + Id.guard(u.id) + Name.guard(u.name) + T.Union(T.String, T.Undefined).guard(u.email); }
  h = hash(h, s);
}
console.log("ok", ok, "fail", fail, "hash", h);
