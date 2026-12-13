interface Metrics {
  count(name: string): number;
}
class Real implements Metrics {
  n = 0;
  count(name: string): number {
    this.n++;
    return name.length + this.n;
  }
}
class Other implements Metrics {
  count(name: string): number {
    return -1;
  }
}
const cache = new WeakMap<Metrics, string>();
const seen = new Set<Metrics>();
const by = new Map<Metrics, number>();
const a: Metrics = new Real();
const b: Metrics = new Other();
cache.set(a, "a");
seen.add(a);
seen.add(b);
seen.add(a);
by.set(b, 2).set(a, 1);
console.log(cache.get(a), cache.get(b), cache.has(a), seen.size, by.get(a), by.get(b));
for (const m of seen) console.log(m.count("xy"));
for (const [m, v] of by) console.log(m.count("q"), v);
const re1 = /a/g;
const re2 = /a/g;
const rs = new Set<RegExp>([re1, re2, re1]);
console.log(rs.size, rs.has(re2));
const s1 = Symbol("x");
const syms = new Map<symbol, number>([[s1, 1]]);
syms.set(Symbol("x"), 2);
console.log(syms.size, syms.get(s1));
const ctors = new Map<typeof Real, string>();
ctors.set(Real, "real");
console.log(ctors.get(Real));
const lit: Metrics = { count: (name: string) => name.length * 10 };
by.set(lit, 9);
console.log(by.get(lit), by.size, by.has({ count: (name: string) => 0 }));
