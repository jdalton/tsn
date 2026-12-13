// Formerly cases-reject/reject_33: a string[] passed to a `readonly unknown[]` parameter that keeps it. The parameter is a dynamic value
// holding the same array (codegen/roview.rs): no copy, so the later push is seen through the kept reference, as in Node.
const kept: (readonly unknown[])[] = [];
function keep(xs: readonly unknown[]): number { kept.push(xs); return xs.length; }
function mut(xs: unknown[]): number { xs.push(1); return xs.length; }
function f(): number {
	const a: string[] = ["x"];
	const n = keep(a);
	a.push("y");
	return n + (kept[0]!.length);
}
console.log(f());
