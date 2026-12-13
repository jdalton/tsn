// An object whose field order is determined at runtime (spread a dictionary, conditional spread), then spread into a dictionary / converted to JSON: stored as a dictionary, with key order matching Node
interface Annotations {
	readonly title?: string;
	readonly default?: string;
}
interface LengthBounds {
	readonly minLength?: number;
	readonly maxLength?: number;
}
type Schema = { readonly [k: string]: unknown };
function strSchema(options: Annotations & LengthBounds & { readonly pattern?: string } = {}): Schema {
	return { type: "string", ...options };
}
function limits(min?: number, max?: number): { [keyword: string]: number } {
	const r: { [keyword: string]: number } = {};
	if (min !== undefined) r["minLength"] = min;
	if (max !== undefined) r["maxLength"] = max;
	return r;
}
function str(o: { min?: number; max?: number; pattern?: string; default?: string } = {}): Schema {
	const pattern = o.pattern === undefined ? {} : { pattern: o.pattern };
	return strSchema({ ...limits(o.min, o.max), ...pattern, ...(o.default === undefined ? {} : { default: o.default }) });
}
console.log(JSON.stringify(str({ default: "d", max: 4, pattern: "x" })));
console.log(JSON.stringify(str({ min: 1 })), JSON.stringify(str()));
const opts: Annotations & LengthBounds = { default: "z", title: "t" };
console.log(JSON.stringify(strSchema(opts)), opts.title, opts.minLength);
