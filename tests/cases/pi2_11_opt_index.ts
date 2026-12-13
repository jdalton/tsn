type Leaf = readonly [code: number, arg: unknown];
const leaves = new Map<string, Leaf>([["a", [1, undefined]], ["b", [2, "x"]]]);
function leafOf(k: string): Leaf | undefined {
	return leaves.get(k);
}
for (const k of ["a", "b", "c"]) {
	const leaf = leafOf(k);
	const flags = (leaf?.[0] ?? 0) | 4;
	console.log(k, flags, leaf === undefined ? "none" : String(leaf[1]));
}
function maybe<T>(b: boolean, x: T): T | undefined {
	return b ? x : undefined;
}
const tags = maybe(true, ["p", "q"]);
const none = maybe(false, [1]);
const dict = maybe<Record<string, number>>(true, { a: 1 });
console.log(tags?.[1], tags?.[5], none?.[0], dict?.["a"], dict?.["zz"]);
let calls = 0;
const idx = () => { calls++; return 0; };
console.log(none?.[idx()], calls, tags?.[idx()], calls);
