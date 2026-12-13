// reduce without an initial value: element 0 is used as the initial value (Horner evaluation in @noble/curves isogenyMap)
const rows: bigint[][] = [[1n, 2n, 3n], [5n], [7n, 1n]];
const x = 10n;
console.log(rows.map((r) => r.reduce((acc, c) => acc * x + c)).join(','));
console.log([1, 2, 3, 4].reduce((a, b) => a + b), ['a', 'b'].reduce((a, b) => a + b));
