// The typed array's index is a dynamic value (an element of any[])
function isPermutation(value: unknown): boolean {
	if (!Array.isArray(value)) return false;
	const seen = new Uint8Array(value.length);
	for (const index of value) {
		if (!Number.isInteger(index) || index < 0 || index >= value.length || seen[index] !== 0) return false;
		seen[index] = 1;
	}
	return true;
}
console.log(isPermutation([2, 0, 1]), isPermutation([0, 0]), isPermutation([0, 1.5]), isPermutation("x"), isPermutation([]));
const parsed: unknown = JSON.parse("[1,0,3,2]");
console.log(isPermutation(parsed));
