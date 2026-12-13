export {};
// spread arguments in every call form: console.log, super(...), super.m(...), o.#m(...), optional calls, new
const arr = [1, "two", { three: 3 }];
console.log(...arr);
console.log("pre", ...arr, "post");
console.log(...[]);
const show = (...args: unknown[]) => console.log(...args);
show("a", [1, 2], null, undefined);

class Base {
  a: unknown[];
  constructor(...a: unknown[]) { this.a = a; }
  sum(...xs: number[]) { let s = 0; for (const x of xs) s += x; return s + this.a.length; }
}
class Derived extends Base {
  #twice(x: number, y: number) { return (x + y) * 2; }
  constructor(...a: unknown[]) {
    super(...a, "extra");
  }
  total(xs: number[]) { return super.sum(...xs, 100); }
  priv(xs: [number, number]) { return this.#twice(...xs); }
}
const d = new Derived(1, 2);
console.log(d.a, d.total([1, 2, 3]), d.priv([3, 4]));

class Probe {
  constructor(...a: unknown[]) { console.log("new.target", new.target === Probe, a); }
}
new Probe(...arr, 9);

type Hooks = { log?: (...a: unknown[]) => void; name: string };
const h: Hooks = { name: "h", log(...a: unknown[]) { console.log(this.name, ...a); } };
const none = [h, undefined][1] as Hooks | undefined;
h.log?.(...arr);
none?.log?.(...arr);
const f: ((...a: number[]) => number) | undefined = (...a) => a.length;
console.log(f?.(...[1, 2, 3]));

