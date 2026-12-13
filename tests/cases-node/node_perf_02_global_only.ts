// Using only the global performance (no import): perf_hooks's implementation must also be included in the program and run first (timeOrigin must already have a value).
const t0 = performance.now();
const origin = performance.timeOrigin;
const spans: number[] = [];
for (let k = 0; k < 3; k++) {
  const s = performance.now();
  let acc = 0;
  for (let i = 0; i < 20000; i++) acc += Math.sqrt(i);
  spans.push(performance.now() - s);
  if (acc < 0) console.log("never");
}
console.log(spans.length, spans.every((s) => s >= 0), origin > 0, performance.now() >= t0);
