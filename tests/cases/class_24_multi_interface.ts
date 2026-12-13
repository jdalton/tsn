// Test a class implementing multiple interfaces: a metric can be both named and measured, and a registry aggregates them uniformly.
interface Named { readonly name: string }

interface Measurable { measure(): number }

interface Metric extends Named, Measurable { readonly unit: string }

class Counter implements Named, Measurable {
  readonly name: string;
  readonly unit: string;
  private hits: number = 0;

  constructor(name: string, unit: string) {
    this.name = name;
    this.unit = unit;
  }

  hit(n: number): void { if (n > 0) this.hits += n; }
  measure(): number { return this.hits; }
}

class Gauge implements Named, Measurable {
  readonly name: string;
  readonly unit: string;
  private samples: number[] = [];

  constructor(name: string, unit: string) {
    this.name = name;
    this.unit = unit;
  }

  record(v: number): void { this.samples.push(v); }

  measure(): number {
    if (this.samples.length === 0) return 0;
    let sum = 0;
    for (const s of this.samples) sum += s;
    return Math.round((sum / this.samples.length) * 100) / 100;
  }
}

class Registry {
  private metrics: Metric[] = [];
  private capacity: number;

  constructor(capacity: number) { this.capacity = capacity; }

  add(metric: Metric): boolean {
    if (this.metrics.length >= this.capacity) return false;
    this.metrics.push(metric);
    return true;
  }

  total(): number {
    let sum = 0;
    for (const m of this.metrics) sum += m.measure();
    return sum;
  }

  report(): void {
    for (const m of this.metrics) console.log(m.name, m.unit, m.measure());
  }
}

const registry = new Registry(5);
const counters: Counter[] = [new Counter("requests", "req"), new Counter("errors", "err")];
const gauges: Gauge[] = [new Gauge("latency", "ms"), new Gauge("cpu", "pct")];
for (const c of counters) registry.add(c);
for (const g of gauges) registry.add(g);
for (let i = 0; i < 20; i++) {
  counters[i % counters.length].hit(3 + (i % 7));
  gauges[i % gauges.length].record(20 + ((i * 17) % 90));
}
console.log("added", registry.add(new Counter("late", "x")), registry.add(new Counter("lost", "x")));
registry.report();
console.log("total", registry.total(), "metrics", counters.length + gauges.length);
console.log("counter0", counters[0].measure(), "gauge0", gauges[0].measure());
