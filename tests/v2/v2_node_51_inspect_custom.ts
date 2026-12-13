export {};
// [util.inspect.custom]: called with (depth, options, inspect) and this = the value by util.inspect, console.log, %s / %O /
// %o and nested values; string results are indented, other results formatted in place; customInspect: false skips it
import * as util from "node:util";

const custom = util.inspect.custom;
class Money {
  constructor(public amount: number, public cur: string) {}
  [custom](depth: number, options: any, inspect: unknown): string {
    return `Money<${this.amount} ${this.cur}> d=${depth} ${inspect === util.inspect}`;
  }
}
class Box {
  constructor(public inner: unknown) {}
  [custom](depth: number, options: any, inspect: typeof util.inspect): string {
    if (depth < 0) return options.stylize("[Box]", "special");
    return "Box(" + inspect(this.inner, { ...options, depth: options.depth === null ? null : options.depth - 1 }) + ")";
  }
}
const opts: string[] = [];
const spy = { [custom](depth: unknown, options: Record<string, unknown>) {
  opts.push(JSON.stringify([depth, Object.keys(options), options.depth, options.breakLength, options.compact, options.colors,
    options.showHidden, options.showProxy, options.customInspect, typeof options.stylize]));
  return { replaced: true };
} };
console.log(new Money(5, "EUR"));
console.log([new Money(1, "USD"), { m: new Money(2, "GBP") }]);
console.log(util.inspect(new Box(new Box(new Box(new Box([1, 2]))))));
console.log(util.inspect(new Box({ a: [1, { b: 2 }] }), { depth: 0 }));
console.log(util.inspect(new Box("s"), { colors: true }));
console.log({ multi: { [custom]: () => "line1\nline2" }, after: 1 });
const same = { x: 1 };
Object.defineProperty(same, custom, { value: function (this: unknown) { return this; }, enumerable: false });
console.log({ same });
console.log({ num: { [custom]: () => 42 }, arr: { [custom]: () => [1, "a"] } });
console.log(util.inspect(new Money(3, "JPY"), { customInspect: false }));
console.log("%s|%O|%o", new Money(4, "CHF"), new Money(5, "CHF"), new Money(6, "CHF"));
console.log(util.format("%s", spy), util.inspect(spy), util.inspect(spy, { depth: null }), util.inspect(spy, { depth: Infinity, extra: 1 } as any));
console.log(util.inspect({ deep: { deeper: spy } }, { breakLength: 40, compact: false }));
console.log(util.inspect(spy, false, 5, false), util.inspect(spy, true));
for (const o of opts) console.log(o);
console.dir(new Money(7, "SEK"));
console.dir(new Money(8, "SEK"), { customInspect: true });
// a class prototype is not inspected with its own inspector
console.log(Money.prototype);
try {
  console.log({ bad: { [custom]() { throw new Error("from custom"); } } });
} catch (e) {
  console.log("caught", (e as Error).message);
}
const p = new Proxy({ t: 1 }, {});
console.log(p, util.inspect(new Proxy(new Money(9, "NOK"), {})));
console.log(String(util.inspect.custom), util.inspect.custom === Symbol.for("nodejs.util.inspect.custom"));
