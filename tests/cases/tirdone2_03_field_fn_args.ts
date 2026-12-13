// bugs.md 12-04 (B): obj.f(x) with f a function value in a field converts its arguments per the parameters (CallDesc FnValue).
interface Opts { a: number; b: string; c: boolean }
const o = {
  f: (p: Pick<Opts, "b" | "c">) => p.b + p.c,
  g(p?: number, q: string = "d") { return String(p) + q; },
};
const full: Opts = { a: 1, b: "x", c: true };
console.log(o.f(full), o.g(), o.g(2), o.g(3, "e"));
class Holder { cb: (v: number, w?: string) => string = (v, w) => v + ":" + w; }
const h = new Holder();
console.log(h.cb(1), h.cb(2, "z"));
