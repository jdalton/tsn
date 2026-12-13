// The global performance and the perf_hooks module: now() is monotonically non-decreasing and has a fractional part; timeOrigin matches Date.now().
import { performance as ph } from "node:perf_hooks";
import * as perf from "perf_hooks";

const a = performance.now();
let x = 0;
for (let i = 0; i < 100000; i++) x += i % 7;
const b = performance.now();
const c = ph.now();
const d = perf.performance.now();
console.log(typeof a, a >= 0, b >= a, c >= b, d >= c, x);
const origin = performance.timeOrigin;
const skew = Math.abs(origin + performance.now() - Date.now());
console.log(origin > 1.7e12, skew < 1000, ph.timeOrigin === origin);
function elapsed(start: number): string {
  return (performance.now() - start >= 0) ? "ok" : "bad";
}
console.log(elapsed(a));
