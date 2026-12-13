// A computed subscript: fractions, negative numbers and NaN are not elements in JavaScript, but ordinary properties on the array (see the original at
// cases-bug8/bug8_18_index_arith). Reading a property that was never written is undefined, writing it can be read back, and length and join are unaffected.
const samples: number[] = [12, 15, 9, 22, 30];

const buckets: number[] = [0, 0, 0, 0, 0];
for (const v of samples) {
  const b = v / 10;
  buckets[b] += 1;
}
console.log("buckets", buckets.join(","), buckets.length);

console.log("frac read", String(samples[samples.length / 2]), String(samples[3 / 2]), String(samples[1.5]));
const slot: number[] = [0, 0, 0];
slot[1.5] = 7;
console.log("slot", slot.join(","), String(slot[1.5]), slot.length);
slot[1.5] += 2;
console.log("slot after +=", slot.join(","), String(slot[1.5]), slot.length);

const neg: number[] = [1, 2, 3];
neg[-1] = 9;
console.log("neg", neg.join(","), String(neg[-1]), String(neg[-2]), neg.length);

const weird: number[] = [4, 5];
weird[Number.NaN] = 1;
console.log("nan", weird.join(","), String(weird[Number.NaN]), String(weird[0 / 0]), weird.length);

// Median: when n is odd, n / 2 is a fraction
function median(xs: number[]): number {
  const sorted = xs.slice();
  sorted.sort((a, b) => a - b);
  const n = sorted.length;
  const mid = sorted[n / 2];
  if (n % 2 === 1) return mid;
  return (sorted[n / 2 - 1] + mid) / 2;
}
console.log("median odd", median([5, 1, 3]), median(samples));
console.log("median even", median([4, 1, 3, 2]), median([10, 2]));
