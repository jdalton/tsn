// An interface with an index signature of "any string key, value unknown" that also declares fields: the value has more keys than declared, stored as a dictionary
declare const STATIC: unique symbol;
type Schema<T = unknown> = { readonly [keyword: string]: unknown } & { readonly [STATIC]?: T };
interface StringSchema extends Schema<string> {
	readonly type: "string";
}
interface IntegerSchema extends Schema<number> {
	readonly type: "integer";
}
function strSchema(options: { readonly minLength?: number; readonly pattern?: string } = {}): Schema<string> {
	return { type: "string", ...options };
}
function str(min?: number): StringSchema {
	return strSchema(min === undefined ? {} : { minLength: min }) as StringSchema;
}
function int(): IntegerSchema {
	return { type: "integer", minimum: 0 } as IntegerSchema;
}
function describe(s: StringSchema | IntegerSchema): string {
	return s.type === "string" ? `str ${String(s["minLength"])}` : `int ${String(s["minimum"])}`;
}
const a = str(3);
const b: Schema = a;
console.log(JSON.stringify(a), a.type, b === a, describe(a), describe(int()), describe(str()));
const all: (StringSchema | IntegerSchema)[] = [a, int()];
console.log(JSON.stringify(all), Object.keys(a).join(","));
