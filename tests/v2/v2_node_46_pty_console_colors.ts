export {};
// console on a terminal colors inspected values (colorMode 'auto': isTTY && getColorDepth() > 2), format strings and
// %s/%d stay plain, util.format never colors, util.inspect only on request
import * as util from "node:util";

console.log({ a: 1, s: "str", n: null, u: undefined, f() {}, d: new Date(0), r: /x/, m: new Map([[1, [2n]]]) });
console.log("plain %s %d %o", "s", 4, [1, "a"], 7, "tail", Symbol("q"));
console.error(["err", 2, true]);
console.log({ deep: { a: { b: { c: {} } } } });
console.dir({ deep: { a: { b: { c: {} } } } });
console.dir({ deep: { a: { b: { c: {} } } } }, { depth: null, colors: false });
console.log([..."x".repeat(20)].map((c, i) => c + i));
console.log(util.format({ a: 1 }), util.inspect({ a: 1 }), util.inspect({ a: 1 }, { colors: true }));
util.inspect.styles.number = "magenta";
console.log(1, [2]);
console.log(process.stdout.hasColors(), process.stderr.isTTY);
