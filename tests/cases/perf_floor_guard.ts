// The inlined versions of Math.floor / ceil / trunc match the library functions (-0, 0.5, large numbers, NaN, infinity);
// Math.floor(a / 2^k) rounds down for negatives too; the i++ after reading a[i] will not cross the array length (guarded_step).
const xs = [0, -0, 0.5, -0.5, 1.5, -1.5, 2.999, -2.999, 4503599627370495.5, -4503599627370495.5, 1e300, -1e300, Infinity, -Infinity, NaN, 0.49999999999999994, -1e-300];
const out: string[] = [];
for (const x of xs) {
  const f = Math.floor(x), c = Math.ceil(x), t = Math.trunc(x);
  out.push(`${Object.is(f, -0) ? "-0" : f}/${Object.is(c, -0) ? "-0" : c}/${Object.is(t, -0) ? "-0" : t}`);
}
console.log(out.join(" "));

let acc = 0;
for (let a = -9; a <= 9; a++) {
  acc = acc * 7 + Math.floor(a / 2) + Math.floor(a / 4) * 3 + Math.floor((a - 5) / 8);
  acc = acc % 1000003;
}
console.log(acc);

// Binary search: lo and hi may be negative
const sorted: number[] = [];
for (let i = 0; i < 1000; i++) sorted.push(i * 3 - 700);
function find(v: number): number {
  let lo = -1;
  let hi = sorted.length;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (sorted[mid] < v) lo = mid;
    else hi = mid;
  }
  return hi;
}
let s = 0;
for (let v = -800; v < 2500; v += 7) s += find(v);
console.log(s);

// Scan: while (... && a[i] < p) i++
const arr: number[] = [1, 2, 3, 4, 5];
let i = 0;
while (i < arr.length && arr[i] < 100) i++;
console.log(i);
let j = arr.length - 1;
while (j >= 0 && arr[j] > 0) j--;
console.log(j);
// Read first, then add
let k = 0;
let sum = 0;
while (k < arr.length) {
  const v = arr[k];
  sum += v;
  k++;
}
console.log(k, sum);
