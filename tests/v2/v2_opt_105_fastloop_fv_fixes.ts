export {};

// A slow iteration can return to the fast entry with a non-integer sum.
function sumAndMask(arr: Float64Array | Int32Array): [number, number] {
  let sum = 0;
  let mask = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += arr[i];
    mask ^= sum | 0;
  }
  return [sum, mask];
}

// Both the bitwise use and the observable sign of the final result matter.
function negate(arr: Int32Array): number[] {
  let last = 1, min = 1, max = 1, acc = 0;
  for (let i = 0; i < arr.length; i++) {
    last = -arr[i];
    min = Math.min(last, 0);
    max = Math.max(last, -1);
    acc = (acc + (last | 0) + (min | 0) + (max | 0)) | 0;
  }
  return [1 / last, 1 / min, 1 / max, acc];
}

// A bitwise operand also exercises the unboxed double negation.
function negateDouble(arr: Int32Array): number[] {
  let last = 1, acc = 0;
  for (let i = 0; i < arr.length; i++) {
    last = -(arr[i] | 0);
    acc ^= last;
  }
  return [1 / last, acc];
}

function jumpIndex(arr: Int32Array, big: number): number {
  let i = 0, acc = 0;
  for (let iter = 0; iter < 2; iter++) {
    // On the second turn 2^53 + 1 rounds to 2^53 before the access fails.
    acc ^= ((i + i) + 3) | 0;
    acc = (acc + (arr[i] | 0)) | 0;
    i = (big + big) + 1;
  }
  return acc;
}

function bottomTest(arr: Int32Array, bound: number, w: number): number {
  let i = bound, acc = 0;
  while (true) {
    // The last turn computes the sum before testing the counter.
    acc ^= ((i + i) + (i + w)) | 0;
    acc = (acc + arr[0]) | 0;
    if (i > bound) break;
    i += 3;
  }
  return acc;
}

// A descending counter can overshoot the negative boundary by a full step.
function bottomDown(arr: Int32Array, bound: number, w: number): number {
  let i = bound, acc = 0;
  while (true) {
    acc ^= ((i + i) + (i + w)) | 0;
    acc = (acc + arr[0]) | 0;
    if (i < bound) break;
    i -= 1024;
  }
  return acc;
}

// Keep these loops in separately compiled functions on both backends.
const pick = Math.random() > 2 ? 1 : 0;
const sum = [sumAndMask, (): [number, number] => [0, 0]][pick];
const neg = [negate, () => [0]][pick];
const negDouble = [negateDouble, () => [0]][pick];
const down = [bottomDown, () => 0][pick];
const index = [jumpIndex, () => 0][pick];
const bottom = [bottomTest, () => 0][pick];

const ints = new Int32Array([10, 20, 0]);
for (const arr of [
  new Float64Array([1, 2, 0.5, 0.5, 1]),
  new Float64Array([0.5, 1]),
  new Float64Array([NaN, 1]),
  new Float64Array([Infinity, 1]),
  new Float64Array([1e20, 1]),
  ints,
]) {
  console.log(sum(arr).join(","));
}
const big = Number("2251799813685247"); // 2^51 - 1
for (const arr of [ints, new Int32Array([0])]) {
  console.log(neg(arr).join(","));
  console.log(negDouble(arr).join(","));
  console.log(index(arr, big));
  console.log(bottom(arr, big, big));
  // On the last turn 3 * i + w = -(2^53 + 1).
  console.log(down(arr, Number("-2251799813685248"), Number("-2251799813682177")));
}
