// bigint as Set elements: deduped by value.
const s = new Set<bigint>();
for (let i = 0n; i < 10n; i++) {
  s.add(i % 3n);
  s.add((2n ** 64n + i) % 4n + 2n ** 64n);
}
console.log(s.size);
for (const v of s) console.log(v);
console.log(s.has(0n), s.has(3n), s.has(2n ** 64n + 3n), s.has(18446744073709551619n), s.has(2n ** 64n + 4n));
s.delete(1n << 64n);
console.log(s.size, s.has(2n ** 64n));
const seen = new Set<bigint>();
let x = 3n;
let steps = 0;
while (!seen.has(x)) {
  seen.add(x);
  x = (x * x + 1n) % (2n ** 61n + 2n ** 40n + 1n);
  steps++;
  if (steps > 2000) break;
}
console.log(steps, seen.size);
const uniq = Array.from(new Set<bigint>([5n, 5n, 2n ** 70n, 2n ** 70n, 2n ** 35n * 2n ** 35n, -5n]));
console.log(uniq.join(" "));
