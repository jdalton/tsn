// Math.hypot with 0, 1, 3+ arguments and spread (pi's easter-egg-3d.ts: Math.hypot(v[0], v[1], v[2])).
console.log(Math.hypot(), Math.hypot(-3), Math.hypot(NaN), Math.hypot(-0));
console.log(Math.hypot(1, 2, 3), Math.hypot(2, 3, 6), Math.hypot(0.1, 0.2, 0.3, 0.4));
console.log(Math.hypot(NaN, Infinity, 1), Math.hypot(1, NaN, 2), Math.hypot(1e200, 1e200, 1e200), Math.hypot(0, -0, 0));
function normalize(v: readonly [number, number, number]): [number, number, number] {
  const length = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / length, v[1] / length, v[2] / length];
}
console.log(normalize([1, 2, 2]).join(" "), normalize([0.3, -0.7, 1.9]).join(" "));
const xs = [1.5, 2.5, 3.5, 4.5];
console.log(Math.hypot(...xs), Math.hypot(...[]), Math.hypot(1, ...xs, 2));
let s = 0;
let seed = 7;
for (let i = 0; i < 2000; i++) {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  const a = (seed / 2147483648 - 0.5) * 10 ** ((i % 41) - 20);
  const b = a * (i % 7) * 0.37;
  const c = (i % 13) - 6.5;
  s += Math.hypot(a, b, c) + Math.hypot(c, a, b, a);
}
console.log(s);
