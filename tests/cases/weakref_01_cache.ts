class Box {
  n: number;
  constructor(n: number) { this.n = n; }
}
type Members = { names: string[]; size: number };
const b = new Box(3);
const r = new WeakRef(b);
console.log(r.deref()?.n, r.deref() === b);
// A cache whose keys are strings and whose values are WeakRefs.
const regexes = new Map<string, WeakRef<RegExp>>();
const cleanup = new FinalizationRegistry<string>((source) => {
  if (regexes.get(source)?.deref() === undefined) regexes.delete(source);
});
function cached(source: string): RegExp {
  const hit = regexes.get(source)?.deref();
  if (hit !== undefined) return hit;
  const re = new RegExp(source);
  regexes.set(source, new WeakRef(re));
  cleanup.register(re, source);
  return re;
}
console.log(cached("a+").test("caab"), cached("a+") === cached("a+"), regexes.size);
// Values are objects with a key.
const byNames = new Map<string, WeakRef<Members>>();
const collected = new FinalizationRegistry<{ readonly key: string; readonly ref: WeakRef<Members> }>(({ key, ref }) => {
  if (byNames.get(key) === ref) byNames.delete(key);
});
function members(names: string[]): Members {
  const key = names.join(",");
  const got = byNames.get(key)?.deref();
  if (got !== undefined) return got;
  const m: Members = { names, size: names.length };
  const ref = new WeakRef(m);
  byNames.set(key, ref);
  collected.register(m, { key, ref });
  return m;
}
console.log(members(["a", "b"]).size, members(["a", "b"]) === members(["a", "b"]));
// Set.
const s: ReadonlySet<string> = new Set(["x", "y"]);
const rs = new WeakRef<ReadonlySet<string>>(s);
console.log(rs.deref()?.has("x"), rs.deref()?.size);
// WeakRef's own identity: two WeakRefs pointing to the same target are two distinct objects.
const refs = new Set<WeakRef<Box>>();
refs.add(new WeakRef(b));
refs.add(new WeakRef(b));
console.log(refs.size, r === r);
for (const e of refs) if (e.deref() === undefined) refs.delete(e);
console.log(refs.size);
// Optional field.
class Holder {
  last: WeakRef<Box> | undefined;
  get(): Box {
    const l = this.last?.deref();
    if (l) return l;
    const made = new Box(7);
    this.last = new WeakRef(made);
    return made;
  }
}
const h = new Holder();
console.log(h.get().n, h.get() === h.get());
// unregister
const tok = {};
const reg2 = new FinalizationRegistry<number>((n) => console.log("gone", n));
reg2.register(b, 1, tok);
reg2.register(h, 2, tok);
console.log(reg2.unregister(tok), reg2.unregister(tok), reg2.unregister(b));
console.log(String(r), `${reg2}`);
// instanceof: the left side is statically known.
const mm = new Map<string, number>();
console.log(r instanceof WeakRef, mm instanceof WeakRef, b instanceof WeakRef);
