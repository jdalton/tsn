// node:util (v2 built-in module): format, inspect, stripVTControlCharacters, styleText, system errors, deprecate
import util, { format, inspect, stripVTControlCharacters, styleText, getSystemErrorName, getSystemErrorMessage, toUSVString, deprecate } from "node:util";

console.log(format("%s is %d years and %i, %f", "Bob", 42.5, 42.5, "1.5"), format("%j %o", { a: 1 }, [1]), format("%%", 1, "x"));
console.log(format(1, "a", { b: [1, 2] }), format("no args"), format());
console.log(inspect({ a: { b: { c: { d: 1 } } } }), inspect({ a: { b: { c: { d: 1 } } } }, { depth: 0 }));
console.log(inspect({ a: { b: { c: { d: { e: 1 } } } } }, { depth: null }), inspect("str"), inspect([1, "x", null, undefined]));
console.log(inspect(new Map([[1, 2]])), inspect([1, 2], { showHidden: true }), typeof inspect.custom);
console.log(JSON.stringify(stripVTControlCharacters("\u001b[31mred\u001b[39m plain \u001b]8;;http://x\u0007link\u001b]8;;\u0007")));
console.log(JSON.stringify(styleText("red", "hi", { validateStream: false })), JSON.stringify(styleText(["bold", "underline"], "x", { validateStream: false })));
console.log(JSON.stringify(styleText("grey", "g", { validateStream: false })), JSON.stringify(styleText("green", "plain")));
console.log(getSystemErrorName(-2), getSystemErrorName(-13), getSystemErrorMessage(-2), getSystemErrorName(-99999));
console.log(JSON.stringify(toUSVString("a\ud800b\udc00c😀")));
process.env.NODE_NO_DEPRECATION = "1";
const old = deprecate((a: number, b: number) => a + b, "old() is deprecated", "DEP_X");
console.log(old(1, 2), old(3, 4));
console.log(typeof util.format, typeof util.inspect, util.format("%s", "default"));
try {
  styleText("nocolor" as "red", "x");
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message.slice(0, 60));
}
try {
  getSystemErrorName(2);
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message);
}
