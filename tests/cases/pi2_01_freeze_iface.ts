// A freshly written object inside Object.freeze({...}), whose destination is an interface with methods (pi's telemetry/noop.ts)
interface Counter { add(n: number, attrs?: Record<string, string>): void; }
interface Histogram { record(n: number): void; }
interface Metrics {
  counter(name: string): Counter;
  histogram(name: string): Histogram;
}
let total = 0;
const noopCounter: Counter = Object.freeze({ add: () => {} });
const realCounter: Counter = Object.freeze({ add: (n: number) => { total += n; } });
const noopHistogram: Histogram = Object.freeze({ record: () => {} });
export const METRICS: Metrics = Object.freeze({
  counter: (name: string) => (name === "real" ? realCounter : noopCounter),
  histogram: () => noopHistogram,
});
const maybe: Counter | undefined = Object.freeze({ add: (n: number) => { total += n * 10; } });
METRICS.counter("real").add(3);
METRICS.counter("noop").add(100);
METRICS.histogram("h").record(5);
maybe?.add(2);
console.log(total);
