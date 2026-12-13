// util: format's various placeholders, inspect's layout (wrap when a line doesn't fit, long arrays in columns, depth, long strings split across lines), stripVTControlCharacters, styleText.
import { format, inspect, stripVTControlCharacters, styleText } from "node:util";

console.log(format("%s is %d years and %i days, %f%%", "Bob", 42.5, 7.9, 1.25));
console.log(format("%j / %s / %s", { a: [1, "x"] }, null, undefined));
console.log(format("no placeholders", 1, "two", true, null));
console.log(format("%s %s", "only one"));
console.log(format("%% %x %c|", "css"));
console.log(format(42, "a", { b: 1 }));
console.log(format("%s", { deep: { deeper: { deepest: 1 } } }));
console.log(format("%O", [1, 2, 3]));
console.log(inspect("it's"), inspect('say "hi" it\'s'), inspect("tab\there\u0001"));
console.log(inspect(-0), inspect(1e21), inspect(12345678901234567890n), inspect(Symbol("s")), inspect(undefined), inspect(null));
console.log(inspect({ a: 1, "b-c": "two", nested: { x: [1, 2, { y: true }] }, empty: {}, list: [] }));
console.log(inspect({ level1: { level2: { level3: { level4: "deep" } } } }));
console.log(inspect({ level1: { level2: { level3: { level4: "deep" } } } }, { depth: 0 }));
console.log(inspect({ level1: { level2: { level3: { level4: "deep" } } } }, { depth: null }));
const nums: number[] = [];
for (let i = 0; i < 30; i++) nums.push(i * 7);
console.log(inspect(nums));
const words: string[] = [];
for (let i = 0; i < 26; i++) words.push("w" + "x".repeat(i % 5));
console.log(inspect(words));
const many: number[] = [];
for (let i = 0; i < 120; i++) many.push(i);
console.log(inspect(many));
console.log(inspect({ description: "a fairly long string value that goes past the limit", other: "another fairly long string value here" }));
console.log(inspect("line one of a long text that should be split\nline two of the same long text\nend"));
console.log(inspect([[1, 2, [3, 4, [5, [6]]]], { k: [{ k2: {} }] }]));
console.log(inspect({ a: 1, b: 2 }, { breakLength: 3 }));
console.log(inspect({ a: { b: 1 } }, { compact: 1 }));

console.log(JSON.stringify(stripVTControlCharacters("\u001b[31mred\u001b[39m plain \u001b]8;;http://x\u0007link\u001b]8;;\u0007 \u009b1mcsi")));
console.log(JSON.stringify(styleText("red", "x")), JSON.stringify(styleText(["bold", "red"], "y", { validateStream: false })));
console.log(JSON.stringify(styleText(["grey", "bgBlackBright"], "z", { validateStream: false })));
try {
  styleText("nope" as "red", "x");
} catch (e) {
  console.log((e as Error).message.slice(0, 60), e instanceof TypeError);
}
