// An optional property has three states: absent, present holding undefined, present with a value. Reads give undefined for the
// first two; Object.keys, `in`, for-in and spread tell them apart (JSON drops both). Random combinations (fixed LCG seed) built
// by literals, rebuilt through a dynamic dictionary into the typed object (superstruct's mask: `{ ...value }` given back as T),
// copied by spread and by Object.assign, all compared with Node.
type Rec = { id: number; a?: string; b?: { n: number }; c?: number };
let seed = 12345;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
}
function isObj(x: unknown): x is { [key: string]: unknown } {
  return typeof x === "object" && x != null;
}
function rebuild<T>(value: T): T {
  if (!isObj(value)) return value;
  const out: { [key: string]: unknown } = { ...value };
  return out as T;
}
function show(tag: string, r: Rec): void {
  const u: unknown = r;
  const ks = isObj(u) ? Object.keys(u) : [];
  const ins = isObj(u) ? ["a" in u, "b" in u, "c" in u].map((x) => (x ? 1 : 0)).join("") : "-";
  let fi = "";
  if (isObj(u)) for (const k in u) fi += k;
  console.log(tag, ks.join(","), Object.keys(r).length, ins, fi, JSON.stringify(r), r.a === undefined, r.b === undefined, r.c === undefined);
}
let total = 0;
for (let i = 0; i < 30; i++) {
  const sa = rnd(3), sb = rnd(3), sc = rnd(3);
  // present (possibly undefined) when the state is not 0; absent when 0
  const full: Rec = { id: i, a: sa === 2 ? "s" + i : undefined, b: sb === 2 ? { n: i } : undefined, c: sc === 2 ? i : undefined };
  const none: Rec = { id: i };
  const pick: Rec = sa === 0 ? none : full;
  show("lit", pick);
  const m = rebuild(pick);
  show("dyn", m);
  const sp: Rec = { ...pick };
  show("spr", sp);
  const as: Rec = Object.assign({ id: -1 }, pick);
  show("asg", as);
  total += Object.keys(m).length;
}
console.log("total", total);
