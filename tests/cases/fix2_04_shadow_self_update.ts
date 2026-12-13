// The right-hand side of the assignment reads the variable itself: the integer shadow cannot be updated by "re-evaluating the right-hand side" (see the original at cases-bug2/bug2_24_fenwick_inversions).
// In the old compiler the shadow of i += i & -i computed to 3 (it recomputed lowbit with the new value), and then a[i] += 1 wrote to a[3].
const a: number[] = [0, 0, 0, 0, 0, 0];
let i = 1;
while (i <= 5) {
  a[i] += 7;
  i += i & -i;
}
console.log(i, a.join(","));

let x = 3;
for (let k = 0; k < 4; k++) {
  x += x & -x;
  console.log("x", x);
}
const b: number[] = [0, 0, 0, 0, 0];
let j = 1;
while (j < 5) {
  b[j] += j;
  j = j * 2 + 1;
}
console.log(j, b.join(","));

let y = 1;
let steps = 0;
while (y < 1000) {
  y = y * 3 + 1;
  steps++;
}
console.log(y, steps);
