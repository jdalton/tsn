// superstruct's object(): in the overload implementation `schema ? Object.keys(schema) : []`, when called without an argument schema has no value
class Struct<T = unknown, S = unknown> {
  schema: S;
  keys: string[];
  constructor(schema: S, keys: string[]) { this.schema = schema; this.keys = keys; }
}
type ObjectSchema = Record<string, Struct<any, any>>;
function object(): Struct<Record<string, unknown>, null>;
function object<S extends ObjectSchema>(schema: S): Struct<unknown, S>;
function object<S extends ObjectSchema>(schema?: S): any {
  const knowns = schema ? Object.keys(schema) : [];
  let n = 0;
  for (const key of knowns) n += key.length;
  return new Struct(schema ? schema : null, n > 0 ? knowns : []);
}
const a = object({ x: object(), y: object() });
console.log(a.keys.length, a.keys.join(","));
const b = object();
console.log(b.keys.length, b.schema === null);
