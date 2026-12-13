// A dictionary whose value type is a union of "interface with an unknown index signature & { default?: never }": still stored as a dictionary
declare const STATIC: unique symbol;
type Schema<T = unknown> = { readonly [keyword: string]: unknown } & { readonly [STATIC]?: T };
interface StringSchema extends Schema<string> {
	readonly type: "string";
}
interface IntegerSchema extends Schema<number> {
	readonly type: "integer";
}
type ParamSchema = (StringSchema | IntegerSchema) & { readonly default?: never };
type Params = { readonly [field: string]: ParamSchema };
function fields(p: Params): string[] {
	return Object.entries(p).map(([k, s]) => `${k}:${s.type}:${String(s["minimum"])}`);
}
const ps: Params = {
	name: { type: "string" } as StringSchema,
	count: { type: "integer", minimum: 1 } as IntegerSchema,
};
console.log(fields(ps).join(" "), JSON.stringify(ps));
