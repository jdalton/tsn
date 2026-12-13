// Object.keys's result (a string array) handed to an array parameter whose elements are string | number (valibot's keyof: `picklist(Object.keys(schema.entries) as ...)`)
type Options = readonly (string | number)[];
function pick(options: Options, extra: string | number): string {
  return options.map((o) => typeof o).join(",") + "|" + options.includes(extra);
}
const entries = { a: 1, b: "x", c: true };
console.log(pick(Object.keys(entries) as Options, "b"));
console.log(pick(Object.keys(entries), 2));
