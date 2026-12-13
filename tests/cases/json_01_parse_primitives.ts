// Testing JSON.parse on various primitives: numbers, strings, booleans, null, with surrounding whitespace, and the typeof of the result.
function kind(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

const inputs: string[] = [
  "0", "1", "-1", "42", "3.25", "-0.5", "1e3", "2E2", "1.5e-3",
  '""', '"hello"', '"with space"', '"123"',
  "true", "false", "null",
  "  7  ", "\n\t true \r\n", " \"padded\" ",
  "[]", "{}", "[1]", '{"a":1}',
];
for (const text of inputs) {
  const v: unknown = JSON.parse(text);
  console.log(JSON.stringify(text), "->", kind(v), JSON.stringify(v));
}

const n: number = JSON.parse("12.5");
const s: string = JSON.parse('"text"');
const b: boolean = JSON.parse("true");
console.log(n * 2, s + "!", b ? "yes" : "no");

const nothing: unknown = JSON.parse("null");
console.log(nothing === null, nothing === undefined, typeof nothing);

let total = 0;
for (const t of ["1", "2", "3.5", "-4", "1e1"]) {
  const v: unknown = JSON.parse(t);
  if (typeof v === "number") total += v;
}
console.log("total", total);

const flags: boolean[] = [];
for (const t of ["true", "false", "true"]) flags.push(JSON.parse(t) as boolean);
console.log(flags.length, flags[0], flags[1], flags[2]);
