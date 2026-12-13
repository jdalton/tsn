// Math.atan2 / Math.hypot (pi's tui/src/colors.ts: OKLCH hue and chroma)
const pts: number[][] = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [3, -4], [-0, 0], [0, -0], [-0, -0], [Infinity, 1], [1, Infinity], [-Infinity, -Infinity], [NaN, 1], [1e-300, 1e300]];
for (const [y, x] of pts) {
  console.log(y, x, Math.atan2(y!, x!), Object.is(Math.atan2(y!, x!), -0));
}
console.log(Math.hypot(3, 4), Math.hypot(-3, 0), Math.hypot(1e200, 1e200), Math.hypot(NaN, Infinity), Math.hypot(1, NaN));
const a = -0.12, b = 0.05;
console.log(((Math.atan2(b, a) * 180) / Math.PI + 360) % 360, Math.hypot(a, b));
