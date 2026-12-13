// Spreading a dictionary and spreading cond ? {} : {...} into an object with fixed fields (pi's contracts/schema.ts, telemetry/memory.ts)
type Bounds = { readonly min?: number; readonly max?: number };
interface NumberSchema { readonly type: "number"; readonly minimum?: number; readonly maximum?: number; readonly default?: number; readonly description?: string }

function limits(options: Bounds, min: string, max: string): { [keyword: string]: number } {
  const result: { [keyword: string]: number } = {};
  if (options.min !== undefined) result[min] = options.min;
  if (options.max !== undefined) result[max] = options.max;
  return result;
}
function defaultOf<T extends string | number | boolean>(options: { readonly default?: T }): { default?: T } {
  return options.default === undefined ? {} : { default: options.default };
}
function numSchema(o: { minimum?: number; maximum?: number; default?: number; description?: string }): NumberSchema {
  return { type: "number", ...o };
}
function num(options: Bounds & { readonly default?: number; readonly description?: string } = {}): NumberSchema {
  const description = options.description;
  return numSchema({
    ...limits(options, "minimum", "maximum"),
    ...defaultOf(options),
    ...(description === undefined ? {} : { description }),
  });
}
function show(s: NumberSchema): string {
  return `${s.type} min=${s.minimum} max=${s.maximum} def=${s.default} desc=${s.description}`;
}
console.log(show(num()));
console.log(show(num({ min: 1 })));
console.log(show(num({ min: 1, max: 9, default: 4 })));
console.log(show(num({ max: 2, description: "two" })));
// Spreading a nullable object, &&, freshly written literals
type P = { a?: number; b?: string; c: number };
function mk(base: { a?: number } | undefined, flag: boolean, s: string): P {
  const o = { c: 1, ...base, ...(flag && { b: s }) };
  return { ...o, ...{ c: o.c + 1 } };
}
const p1 = mk(undefined, false, "x");
const p2 = mk({ a: 5 }, true, "y");
console.log(p1.a, p1.b, p1.c, p2.a, p2.b, p2.c);
// cond ? {} : {...} stored in a variable first (its type is a union of two object types)
type S = { type: "string"; pattern?: string; minLength?: number };
function str(options: { pattern?: string; min?: number } = {}): S {
  const pattern = options.pattern === undefined ? {} : { pattern: options.pattern };
  return { type: "string", ...limits(options, "minLength", "maxLen"), ...pattern };
}
const s1 = str({ pattern: "^a", min: 2 });
console.log(s1.type, s1.pattern, s1.minLength);
console.log(str().pattern);
