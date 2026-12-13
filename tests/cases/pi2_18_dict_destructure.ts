// Destructuring from a "value unknown dictionary": keys with $, missing keys are undefined, rest is a new dictionary without those keys; spreading a string array inside an array literal
type SchemaObject = { readonly [keyword: string]: unknown };
function strip(node: SchemaObject): SchemaObject {
	const { unevaluatedProperties, $id: _id, ...rest } = node;
	console.log(String(unevaluatedProperties), String(_id));
	return rest;
}
const a = strip({ $id: "x", type: "object", unevaluatedProperties: false, title: "t" });
console.log(JSON.stringify(a), JSON.stringify(strip({ type: "string" })));
function copyNames(names: readonly string[]): unknown[] {
	return [...names, "end"];
}
const ns = ["a", "b"];
const c = copyNames(ns);
ns.push("z");
console.log(c.length, JSON.stringify(c));
