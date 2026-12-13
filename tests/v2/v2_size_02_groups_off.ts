// The built-in groups a program does not name are left out (src/emit_c.rs group_inits: RegExp, Date, JSON,
// String.prototype.normalize): what is left keeps working without them — string split / replace with string patterns,
// inspecting values, an error's message and stack.
const s = "a,b,,c";
console.log(s.split(","), s.split(",", 2), s.split(""), "abc".split("b"), "a,b,c".split({ toString() { return ","; } } as unknown as string));
console.log(s.replace(",", ";"), s.replaceAll(",", "|"), "aXbX".replace("X", (m: string) => m.toLowerCase()));
console.log({ a: 1, b: [1, 2, { c: "x" }], d: new Map([[1, 2]]), e: new Set(["y"]) }, [undefined, null, 1.5, -0]);
console.log(String(Symbol("q")), typeof Symbol.iterator, [1, 2, 3].map((x) => x * 2).join("-"));
try {
  throw new TypeError("boom");
} catch (e) {
  console.log((e as Error).message, (e as Error).name, typeof (e as Error).stack);
}
class P { constructor(public x: number) {} }
console.log(new P(3), Object.keys(new P(4)), "é".length, "Ab".toUpperCase(), "Ab".toLowerCase());
