// A generic function the type checker computes as returning undefined, whose body returns the real value under @ts-expect-error (valibot's getDefault)
type DefOf<T> = T extends { def: infer D } ? D : undefined;
interface Base { readonly kind: string; readonly "~run": (x: number) => number }
function getDef<T extends Base>(s: T): DefOf<T> {
  // @ts-expect-error
  return s.def;
}
function run(schemas: Base[]): unknown[] {
  const out: unknown[] = [];
  for (const s of schemas) {
    const v: unknown = getDef(s);
    out.push(v, s["~run"](1));
  }
  return out;
}
const a = { kind: "opt", def: "-", "~run": (x: number) => x + 1 };
const b = { kind: "num", def: 42, "~run": (x: number) => x * 10 };
const c = { kind: "none", "~run": (x: number) => -x };
console.log(JSON.stringify(run([a, b, c])));
// Reading .length on an array stored as a dynamic value in a union group (valibot's r.issues.length)
type Res = { ok: true; items: undefined } | { ok: false; items: [unknown, ...unknown[]] };
function check(n: number): Res {
  return n > 0 ? { ok: true, items: undefined } : { ok: false, items: [{ m: "neg" }, { m: "small" }] };
}
for (const n of [1, -1]) {
  const r = check(n);
  console.log(r.ok, r.ok ? 0 : r.items.length);
}
