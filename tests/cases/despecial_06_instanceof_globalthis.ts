// `value instanceof globalThis.X` on values of unknown type (typebox 1.3.27 guard/globals.ts): the same as the bare global X.
function IsRegExp(value: unknown): value is RegExp {
  return value instanceof globalThis.RegExp;
}
function IsSet(value: unknown): value is Set<unknown> {
  return value instanceof globalThis.Set;
}
function IsMap(value: unknown): value is Map<unknown, unknown> {
  return value instanceof globalThis.Map;
}
function IsDate(value: unknown): value is Date {
  return value instanceof globalThis.Date;
}
function IsArray(value: unknown): value is unknown[] {
  return value instanceof globalThis.Array;
}
const values: unknown[] = [/a+/g, new Set([1]), new Map([["k", 1]]), new Date(0), [1, 2], "s", 3, null, undefined, { a: 1 }];
for (const v of values) {
  console.log([IsRegExp(v), IsSet(v), IsMap(v), IsDate(v), IsArray(v)].map((b) => (b ? 1 : 0)).join(""));
}
const r: unknown = values[0];
if (IsRegExp(r)) console.log(r.source, r.flags);
