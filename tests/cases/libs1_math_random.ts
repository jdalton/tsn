// Math.random(): in [0, 1), not a constant (the output only checks properties, like Node)
let lo = 1, hi = 0, distinct = new Set<number>();
for (let i = 0; i < 1000; i++) {
  const r = Math.random();
  if (r < lo) lo = r;
  if (r > hi) hi = r;
  distinct.add(r);
}
const xs = [10, 20, 30];
const pick = xs[(Math.random() * xs.length) | 0];
console.log(lo >= 0, hi < 1, lo < 0.05, hi > 0.95, distinct.size > 990, xs.includes(pick));
