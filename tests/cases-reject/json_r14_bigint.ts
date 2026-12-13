// expect-error: bigint
// Node throws here: TypeError: Do not know how to serialize a BigInt.
const big = 123n;
console.log(JSON.stringify(big));
