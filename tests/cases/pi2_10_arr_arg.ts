// A string array handed to a read-only, non-retained unknown[] parameter: a copy is indistinguishable from the original
const BITS = new Map<string, number>([["string", 1], ["number", 2], ["boolean", 4]]);
function typeMask(types: readonly unknown[]): number {
	let mask = 0;
	for (const t of types) if (typeof t === "string") mask |= BITS.get(t) ?? 0;
	return mask;
}
function count(xs: readonly unknown[]): number {
	return xs.length;
}
function anyOf(names: string[]): number {
	const types: string[] = [];
	for (const n of names) if (n !== "x") types.push(n);
	const m = typeMask(types);
	types.push("number");
	return m * 10 + count(types) + typeMask(types);
}
console.log(anyOf(["string", "x", "boolean"]));
console.log(anyOf([]));
console.log(typeMask(["number", "string"]));
