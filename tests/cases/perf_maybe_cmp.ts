// Relational comparisons where a side may be undefined (int64-stored array read out of bounds, INT64_MIN sentinel):
// any comparison with undefined is false. Every operator with the raw value on the left, on the right, and on both sides (maybecmp.rs).
const a: number[] = [];
for (let k = 0; k < 6; k++) a.push(k * 3 - 7);
let counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
for (let i = 0; i < 9; i++) {
  for (let j = 0; j < 9; j++) {
    const x = a[i];
    const y = a[j];
    for (let p = -9; p <= 9; p++) {
  if (x < p) counts[0]++;
  if (x <= p) counts[1]++;
  if (x > p) counts[2]++;
  if (x >= p) counts[3]++;
  if (p < y) counts[4]++;
  if (p <= y) counts[5]++;
  if (p > y) counts[6]++;
  if (p >= y) counts[7]++;
  if (x < y) counts[8]++;
  if (x <= y) counts[9]++;
  if (x > y) counts[10]++;
  if (x >= y) counts[11]++;
    }
  }
}
console.log(counts.join(" "));
// Hoare partition reading past a sentinel (the quicksort shape)
const ks: number[] = [];
let seed = 7;
for (let k = 0; k < 50; k++) { seed = (seed * 48271) % 2147483647; ks.push(seed % 100); }
let i = 0;
let j = ks.length - 1;
const pivot = ks[25];
while (i <= j) {
  while (ks[i] < pivot) i++;
  while (ks[j] > pivot) j--;
  if (i <= j) { const t = ks[i]; ks[i] = ks[j]; ks[j] = t; i++; j--; }
}
let n = 0;
while (n < 60) { const v = ks[n]; if (v >= -1) n++; else break; }
console.log(i, j, n, ks.join(","));
