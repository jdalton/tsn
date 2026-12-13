declare const STATIC: unique symbol;
type Schema<T = unknown> = { readonly [keyword: string]: unknown } & { readonly [STATIC]?: T };
function str(options: { readonly minLength?: number } = {}): Schema<string> {
	return { type: "string", ...options };
}
const s = str({ minLength: 2 });
console.log(JSON.stringify(s), s["type"]);
