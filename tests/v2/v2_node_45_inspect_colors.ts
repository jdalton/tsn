export {};
// util.inspect / formatWithOptions with colors: the stylize hook, the user-mutable inspect.styles / inspect.colors
// tables, and line breaking measured on the uncolored text
import * as util from "node:util";

const show = (s: string): void => console.log(JSON.stringify(s));
class Foo { a = 1; }
const vals: unknown[] = [
  "str", 42, -0, 12n, true, null, undefined, Symbol("s"), [1, "two", , 4], { a: 1, "b-c": "x", [Symbol("k")]: 2 },
  /re/g, new Date(0), new Number(3), new String("ab"), function named() {}, () => 1, { get g() { return 1; } },
  { a: { b: { c: { d: 1 } } } }, new Map([["k", 1]]), new Set([1, "s"]), new Foo(), new Error("boom").message,
  Array.from({ length: 30 }, (_, i) => i * 1000), { long: "x".repeat(60), other: "y".repeat(10) },
];
for (const v of vals) show(util.inspect(v, { colors: true }));
const circ: Record<string, unknown> = { name: "c" };
circ.self = circ;
show(util.inspect(circ, { colors: true }));
show(util.formatWithOptions({ colors: true }, "%s %d %O x", "s", 5, { a: "b" }, [1], "tail"));
show(util.formatWithOptions({ colors: false }, "%O", { a: "b" }));
console.log(Object.keys(util.inspect.styles).join(","));
console.log(Object.keys(util.inspect.colors).join(","));
console.log(JSON.stringify(util.inspect.colors.red), JSON.stringify(util.inspect.colors.grey));
util.inspect.styles.number = "blue";
util.inspect.styles.string = "inverse";
show(util.inspect({ n: 1, s: "x" }, { colors: true }));
(util.inspect.colors as Record<string, [number, number]>).blue = [94, 39];
show(util.inspect([1], { colors: true }));
util.inspect.styles.number = "nonexistent";
show(util.inspect([1], { colors: true }));
show(util.inspect([1], { colors: false }));
