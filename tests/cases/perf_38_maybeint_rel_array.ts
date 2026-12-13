// undefined read out of bounds from a plain number array used only for comparison (w-libs2 e1566946 makes it faithfully return undefined):
// The variable is still stored as "integer with INT64_MIN representing undefined"; in comparisons, undefined participates as false (quicksort's `const hi = stack[top]; if (lo >= hi) ...`)
const stack: number[] = [];
for (let k = 0; k < 8; k++) stack.push(k * 3);
let top = 4;
let hits = 0;
let misses = 0;
for (let r = 0; r < 12; r++) {
  const hi = stack[top];
  const lo = stack[top - 1];
  if (lo >= hi) hits++;
  else if (lo < hi) hits += 2;
  else misses++;
  if (hi > 5) hits += 10;
  top++;
}
console.log(hits, misses, top);
// Read after writing: the out-of-bounds one is faithfully undefined
const xs: number[] = [5, 1, 4];
let neg = 0;
for (let i = 0; i < 5; i++) {
  const a = xs[i];
  const b = xs[i + 1];
  if (a <= b || a > b) neg++;
}
console.log(neg);
