// pi cli.ts `new Marked()` (marked's `constructor(...args: MarkedExtension<P, R>[])`) refused with "missing arguments in call" once
// Marked was erased (one copy for the family): the rest element was taken from the call's instantiation (MarkedExtension<string, string>)
// while the erased constructor's parameter holds the erased element; the arguments must be packed per the callee's parameter.
interface Ext<T> { name: string; value?: T }
class Box<T = string> {
  items: Ext<T>[];
  constructor(...xs: Ext<T>[]) { this.items = xs; }
  names(): string { return this.items.map((x) => x.name).join(",") || "-"; }
}
const a = new Box();
const b = new Box<number>({ name: "n", value: 1 }, { name: "m" });
const c = new Box<string>({ name: "s", value: "v" });
const all: unknown[] = [a, b, c];
for (const x of all) {
  if (x instanceof Box) console.log(x.names(), x.items.length);
}
console.log(a.names(), b.items[0].value, c.items[0].value);
