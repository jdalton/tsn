export {};
// Array: flatMap, reduceRight, copyWithin, toReversed/toSorted/toSpliced/with, keys/values/entries;
// BigInt; String.raw / isWellFormed / toWellFormed; Number.prototype.toExponential; Error.captureStackTrace
console.log([1, 2, 3].flatMap((x) => [x, x * 10]), ([[1], 2, [[3]]] as any[]).flatMap((x: any) => x), ["a b", "c"].flatMap((s) => s.split(" ")));
console.log(([1, 2, 3, 4] as any[]).reduceRight((a: any, b: any) => a + "-" + b), [[0, 1], [2, 3]].reduceRight((acc, x) => acc.concat(x), [] as number[]));
console.log([1, 2, 3, 4, 5].copyWithin(0, 3), [1, 2, 3, 4, 5].copyWithin(-2, 0, 2));
const a: any = [3, 1, 2];
console.log(a.toReversed(), a.toSorted(), a.toSorted((x: number, y: number) => y - x), a.toSpliced(1, 1, 9, 9), a.with(-1, 7), a);
for (const [i, v] of ["x", "y"].entries()) console.log(i, v);
console.log([...["p", "q"].keys()], [...["p", "q"].values()], Array.from(["m"].entries()));
const it = [7, 8].values();
console.log(it.next(), it.next(), it.next());
const grow = [1];
for (const v of grow.values()) { if (v < 3) grow.push(v + 1); console.log("grow", v); }

console.log((255n).toString(16), (-255n).toString(2), (12345678901234567890n).toString(36), (0n).toString(7), 10n.toString());
console.log(BigInt(42), BigInt("0x1f"), BigInt(" 123 "), BigInt(true), BigInt(2 ** 60), typeof BigInt(1));
console.log(Number(2n ** 64n), Number(-5n), (1234567n).toLocaleString(), (-1000n).toLocaleString(), (5n).valueOf());
console.log(BigInt.asIntN(8, 255n), BigInt.asUintN(8, -1n), BigInt.asIntN(64, 2n ** 63n), BigInt.asUintN(64, -1n), BigInt.asIntN(3, 4n));
const big: bigint | number = 10n;
console.log(big.toString(), `${big}`);

console.log(String.raw`a\nb${1 + 1}\t${"x"}`, String.raw({ raw: ["x", "y", "z"] } as any, 1, 2, 3));
console.log(("ab" as any).isWellFormed(), ("a\uD800b" as any).isWellFormed(), JSON.stringify(("a\uD800b\uDC00" as any).toWellFormed()), ("😀" as any).isWellFormed());

console.log((123.456).toExponential(), (123.456).toExponential(2), (0).toExponential(), (0).toExponential(3), (1e21).toExponential(), (-0.00015).toExponential(1));
console.log((1.5e-7).toExponential(), (5e-324).toExponential(), (1.25).toExponential(1), (100).toExponential(), Infinity.toExponential(), NaN.toExponential(2));

(Error as any).stackTraceLimit = 0;
const holder: any = { name: "Custom", message: "boom" };
(Error as any).captureStackTrace(holder);
console.log(holder.stack, Object.keys(holder));
