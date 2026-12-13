// Loop trip counts bound a counter (trip_bound_inner / for_trips in ints.rs): counting by ±1 without stopping at 2^53;
// Nested loops must multiply in the outer loop's trip count (previously only the inner one was counted, so the upper bound was wrongly too small). Results must match Node.
let x = 1;
let acc = 0;
for (let i = 0; i < 200000; i++) {
  x = (x * 48271) % 2147483647;
  if (x % 2 === 0) acc++;
}
console.log("acc", acc, x);

// Nested: c actually reaches 3 million, t is only 2000 long, t[c] is undefined
const t = new Int32Array(2000);
let c = 0;
let down = 0;
for (let k = 0; k < 3000; k++) {
  for (let i = 0; i < 1000; i++) {
    c++;
    down--;
  }
}
console.log("nested", c, down, t[c], String(t[c - 2999000]), c * c * 1000, down * down * down);

// The outer loop is a while: give up, still correct
let w = 0;
let n = 0;
while (n < 50) {
  for (let i = 0; i < 100000; i++) w++;
  n++;
}
console.log("while", w, w * w * w * 1000);

// A counter inside a function restarts on each call
function count(lim: number): number {
  let k = 0;
  for (let i = 0; i < 1000; i++) if (i % 3 !== lim) k++;
  return k;
}
let tot = 0;
for (let r = 0; r < 5000; r++) tot += count(r % 3);
console.log("fn", tot);
