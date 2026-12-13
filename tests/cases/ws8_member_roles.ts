// WS8: a class member's role (plain key, symbol key, private) comes from its declaration, not from its C name:
// user members named like internal keys (`__x`, `sym_k`, `priv_p`) are ordinary properties.
const TAG = Symbol("tag");
class A {
  __x = 1;
  sym_k = 2;
  priv_p = 3;
  #q = 4;
  [TAG] = 5;
  __m(): number { return this.#q; }
  get __g(): number { return 6; }
}
const a = new A();
const u: unknown = a;
const o = u as object;
for (const k of ["__x", "sym_k", "priv_p", "#q", "q", "__m", "__g", "tag"]) console.log(k, k in o);
console.log(a.__x + a.sym_k + a.priv_p + a.__m() + a.__g + a[TAG]);
