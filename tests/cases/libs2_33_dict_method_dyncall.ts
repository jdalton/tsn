// A method using this in a schema stored as a dictionary (with a quoted key like '~run'):
// called via `s['~run'](...)` and via `this.getter(v)['~run'](...)` (the receiver is the result of the call, valibot's lazy), this is always that dictionary;
// each method's parameter representation may differ (called by the dynamic calling convention)
export {};
interface Schema {
  readonly kind: string;
  readonly "~run": (value: unknown) => string;
}
function num(min: number): Schema {
  return {
    kind: "number",
    "~run"(value) {
      return typeof value === "number" && value >= min ? `${this.kind}>=${min}` : `not ${this.kind}`;
    },
  };
}
function str(): Schema {
  return {
    kind: "string",
    "~run"(value: unknown) {
      return typeof value === "string" ? `${this.kind}(${value.length})` : `not ${this.kind}`;
    },
  };
}
interface Lazy extends Schema {
  readonly getter: (input: unknown) => Schema;
}
function lazy(getter: (input: unknown) => Schema): Lazy {
  return {
    kind: "lazy",
    getter,
    "~run"(value) {
      return this.getter(value)["~run"](value);
    },
  };
}
const schemas: Schema[] = [num(2), str(), lazy((v) => (typeof v === "string" ? str() : num(0)))];
for (const s of schemas) console.log(s["~run"](5), s["~run"]("abc"), s["~run"](1));
