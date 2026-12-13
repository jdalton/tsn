function f(x: number): string {
  if (x > 1) return "ok";
  throw Error("no ctx " + x);
}
try { f(0); } catch (e) { console.log((e as Error).message, e instanceof Error); }
const t = TypeError("bad");
console.log(t.name, t.message, t instanceof TypeError);
const r = RangeError("r");
console.log(r.name, String(r));
