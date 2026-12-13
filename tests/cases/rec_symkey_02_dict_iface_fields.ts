// A dictionary-style interface (with a string index and declared fields) assigned to an object type with only declared fields: the whole thing is still a dictionary
declare const STATIC: unique symbol;
type Schema<T = unknown> = { readonly [keyword: string]: unknown } & { readonly [STATIC]?: T };
interface StringSchema extends Schema<string> { readonly type: "string" }
interface IntegerSchema extends Schema<number> { readonly type: "integer" }
type ParamSchema = (StringSchema | IntegerSchema) & { readonly default?: never };
type Params = { readonly [field: string]: ParamSchema };
function str(): StringSchema { return { type: "string" }; }
function int(min: number): IntegerSchema { return { type: "integer", minimum: min }; }
function fields(p: Params): string {
  return Object.entries(p).map(([k, s]) => `${k}:${s.type}${s.default === undefined ? "" : "!"}:${JSON.stringify(s)}`).join(" ");
}
const params: Params = { name: str(), count: int(0) };
console.log(fields(params));
