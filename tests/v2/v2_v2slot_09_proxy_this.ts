// Regression: a class method whose `this` is a Proxy forwarding to an instance.
// The entry contract threw "this is not a plain class instance"; a failed check now runs the generic body.
// A method called with `this` = a proxy that forwards to an instance (pi's `theme`: `new Proxy({} as Theme, { get: ... })`,
// then theme.getColorMode()): `this.mode` reads through the proxy; a hot method's entry check must not throw.
class Theme {
  readonly name?: string;
  readonly sourcePath?: string;
  private mode: string;
  private readonly fg = new Map<string, string>();
  constructor(mode: string, name?: string) { this.name = name; this.sourcePath = undefined; this.mode = mode; this.fg.set("a", "x"); }
  getColorMode(): string { return this.mode; }
  fgAnsi(k: string): string { return this.fg.get(k) ?? ""; }
}
function warm(t: Theme, n: number): number {
  let c = 0;
  for (let i = 0; i < n; i++) c += t.getColorMode().length + t.fgAnsi("a").length;
  return c;
}
const t = new Theme("truecolor", "dark");
const theme: Theme = new Proxy({} as Theme, { get(_target, prop) { return (t as unknown as Record<string | symbol, unknown>)[prop]; } });
let s = String(warm(t, 1000)) + ",";
s += theme.getColorMode() + "," + theme.fgAnsi("a") + "," + warm(theme, 3);
console.log(s);
// a method read by a computed key and applied to another object
class Acc {
  n = 1;
  m = 2;
  add(x: number): number { return this.n + this.m + x; }
}
function hot(a: Acc, k: number): number {
  let s = 0;
  for (let i = 0; i < k; i++) s += a.add(i);
  return s;
}
const acc = new Acc();
const key = ["add", "x"][Number(s.length > 100) ? 1 : 0] as keyof Acc;
const fn = (acc as any)[key] as (x: number) => number;
console.log(hot(acc, 100), fn.call({ n: 10, m: 20 }, 1), Reflect.apply(fn, { m: 5, n: 6 }, [2]));
