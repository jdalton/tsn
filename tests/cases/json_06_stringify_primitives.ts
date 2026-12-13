// Testing JSON.stringify output of various primitives: numbers (including NaN, Infinity, -0), strings, booleans, null, undefined.
const nums: number[] = [0, -0, 1, -1, 1.5, 0.1, 0.1 + 0.2, 1e21, 1e-7, 123456789012345680000, 1 / 3, 2 ** 53, -(2 ** 53), 5e-324, 1.7976931348623157e308, NaN, Infinity, -Infinity, 100, 1e5, 123456.789];
for (const n of nums) console.log(n, JSON.stringify(n));
console.log(JSON.stringify(nums));

console.log(JSON.stringify(""), JSON.stringify("plain"), JSON.stringify("it's"), JSON.stringify('say "hi"'), JSON.stringify("back\\slash"));
console.log(JSON.stringify(true), JSON.stringify(false), JSON.stringify(null));
console.log(JSON.stringify(undefined), JSON.stringify(undefined) === undefined, JSON.stringify(undefined) ?? "was undefined");

function maybe(flag: boolean): number | undefined {
  return flag ? 7 : undefined;
}
console.log(JSON.stringify(maybe(true)), JSON.stringify(maybe(false)), JSON.stringify(maybe(false)) ?? "nothing");

function orNull(flag: boolean): string | null {
  return flag ? "value" : null;
}
console.log(JSON.stringify(orNull(true)), JSON.stringify(orNull(false)));

const text = JSON.stringify(12.5);
console.log(text.length, text + "!", text === "12.5");
const quoted = JSON.stringify("a\nb");
console.log(quoted.length, quoted);

console.log(`${JSON.stringify(1)}|${JSON.stringify("s")}|${JSON.stringify(null)}|${JSON.stringify(undefined)}|${JSON.stringify(NaN)}`);

const u: unknown = 5;
const v: unknown = "five";
const w: unknown = undefined;
console.log(JSON.stringify(u), JSON.stringify(v), JSON.stringify(w), JSON.stringify(w) === undefined);

let lengths = 0;
for (const s of ["a", "ab", "abc"]) lengths += JSON.stringify(s).length;
console.log(lengths);
