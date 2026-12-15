// A tagged index may use an integer copy only after an exact entry check.
// Keep the comparison in Number space and preserve effects on side exits.
export {};

function bump(batch: any, amount: number) {
  const values = batch.values;
  const n = batch.limit;
  let i = batch.begin;
  for (; i < n; i++) values[i] = values[i] + amount;
  return i;
}

function shift(a: any, begin: any, limit: any, amount: number) {
  return bump.call(undefined, { values: a, begin, limit }, amount);
}

function check(a: any, start: any, end: any, delta = 2) {
  const result = shift(a, start, end, delta);
  console.log(typeof result, result, 1 / result, a.length, a[0], a[1], a[2], a[3], a[4]);
}

check([], -0, 0);
check([4], 0, 1);
check([1, 2, 3], 2, 1);
check([1, 2, 3], -0, 2);
check([1, 2, 3], 0, 1.5);
check([1, 2, 3], 0.5, 2);
check([1, 2, 3], -1, 2);
check([1, 2, 3], NaN, 1);
check([1, 2, 3], 0, NaN);
check([], Infinity, Infinity);
check([], 2 ** 51, 2 ** 51);
check([], 2 ** 53, 2 ** 53);
// Empty entries keep the original Number, even without an array view.
console.log(1 / shift(null, -0, NaN, 1));
// A large exact integer can reach the first read. Its unsigned bounds
// check must resume ordinary property access before the first increment.
for (const key of [2 ** 51, -(2 ** 51) - 1]) {
  const sparse: any = [5];
  sparse[key] = 9;
  console.log(shift(sparse, key, key + 1, 2), sparse[key], sparse[0], sparse.length);
}
check({ 9007199254740991: 11 }, 2 ** 53 - 1, 2 ** 53);
check([1, 2, 3], "1", 3);
check([1, 2, 3], { valueOf() { return 1; }, toString() { return "1"; } }, 3);
check([1, 2, 3], 0, "2");
check([1, "x", 3, 4], 0, 4);
check([1, , 3, 4], 0, 4);
check([1, 2], 0, 4);
check([Infinity, NaN, -Infinity, 0.1], 0, 4, 0.2);
check(new Float64Array([1, 2, 3]), 0, 3);
const zero = [-0];
shift(zero, 0, 1, -0);
console.log(1 / zero[0]);

// Side exits resume after every completed store. A getter changes later
// elements and forces array growth. The next iteration needs a fresh view.
const changing: any[] = [1, 2, , 4, 5];
Object.setPrototypeOf(changing, {
  get 2() {
    console.log("read", changing[0], changing[1]);
    changing[1000] = 100;
    changing[3] = 30;
    Object.setPrototypeOf(changing, Array.prototype);
    return 40;
  }
});
check(changing, 0, 5);

const boxes: any[] = [1, { valueOf() {
  console.log("coerce", boxes[0]);
  boxes[2] = 100;
  return 7;
} }, 3, 4];
check(boxes, 0, 4);
const bad = [1, { valueOf() { throw "stop"; } }, 3];
try {
  shift(bad, 0, 3, 2);
} catch (e) {
  console.log(e, bad[0], bad[2]);
}
let calls = 0;
check([1, 2, 3], 0, { valueOf() { return ++calls < 3 ? 3 : 1; } });
console.log("tests", calls);

// Extra uses need the full value, including the fractional quotient.
function fractions(a: any, i: any, end: any) {
  for (; i < end; i++) a[i] += i / 2;
  console.log(i, a[0], a[1], a[2], a[3]);
}
fractions([3, 4, 5, 6], 0, 4);
fractions([3, 4, 5, 6], "0", "4");
fractions([3, 4, 5, 6], { valueOf() { return 0; }, toString() { return "0"; } }, 4);
