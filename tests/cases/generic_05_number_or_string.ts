// Testing union-type constraints: T extends number | string; use the same generic logic to bucket the two kinds of keys and aggregate.
function normalizeKey<T extends number | string>(value: T): string {
  if (typeof value === "number") {
    return "num:" + (value % 100);
  }
  return "str:" + value.length + ":" + value;
}

function bucketOf<T extends number | string>(value: T): number {
  if (typeof value === "number") {
    return value % 7;
  }
  let sum = 0;
  for (let i = 0; i < value.length; i++) {
    sum += value.charCodeAt(i);
  }
  return sum % 7;
}

function describe<T extends number | string>(value: T): string {
  if (typeof value === "number") {
    return value > 50 ? "big-number" : "small-number";
  }
  return value.length > 4 ? "long-string" : "short-string";
}

function foldBuckets<T extends number | string>(values: T[]): number[] {
  const buckets: number[] = [0, 0, 0, 0, 0, 0, 0];
  for (const value of values) {
    const index = bucketOf(value);
    buckets[index] += typeof value === "number" ? value : value.length;
  }
  return buckets;
}

const numbers: number[] = [];
for (let i = 0; i < 60; i++) {
  numbers.push(i * 11 - 7);
}
const words: string[] = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta"];
const wordValues: string[] = [];
for (let i = 0; i < 40; i++) {
  wordValues.push(words[i % words.length] + (i % 5));
}

const numberBuckets = foldBuckets(numbers);
const wordBuckets = foldBuckets(wordValues);
let total = 0;
for (let i = 0; i < numberBuckets.length; i++) {
  total += numberBuckets[i] + wordBuckets[i];
}
console.log("numKeys", normalizeKey(12345), normalizeKey(7));
console.log("strKeys", normalizeKey("session"), normalizeKey("x"));
console.log("describe", describe(99), describe(3), describe("abcdef"), describe("ab"));
console.log("buckets", numberBuckets.length, numberBuckets[0] + wordBuckets[0], total);
console.log("checksum", numberBuckets[3] * 100 + wordBuckets[6]);
