// String.raw`...` (used to build a regex in pi's tui/src/colors.ts): backslashes are kept as-is, interpolation as usual
const NUMBER_PATTERN = String.raw`[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`;
console.log(NUMBER_PATTERN, NUMBER_PATTERN.length);
const re = new RegExp(`^(${NUMBER_PATTERN})$`);
console.log(re.test("1.5e+3"), re.test("abc"));
const n = 42;
console.log(String.raw`a\nb${n}\t${"x" + n}\u0041`);
console.log(String.raw`C:\path\to\${n}`);
console.log(String.raw``.length, String.raw`\``);
