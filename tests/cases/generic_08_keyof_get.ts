// Testing generic keyof indexed access: get<T, K extends keyof T> returns T[K], and, together with type guards, aggregates metrics.
interface Metric {
  id: number;
  latency: number;
  retries: number;
  region: string;
  ok: boolean;
}

function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function firstPresent<T>(values: (T | null | undefined)[]): T | null {
  for (const value of values) {
    if (isPresent(value)) return value;
  }
  return null;
}

function sumNumericField<T, K extends keyof T>(items: T[], key: K): number {
  let sum = 0;
  for (const item of items) {
    const value = get(item, key);
    if (typeof value === "number") sum += value;
  }
  return sum;
}

function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  const out: T[K][] = [];
  for (const item of items) {
    out.push(get(item, key));
  }
  return out;
}

const metrics: Metric[] = [];
for (let i = 0; i < 90; i++) {
  metrics.push({
    id: 500 + i,
    latency: (i * 13) % 250,
    retries: i % 5,
    region: i % 3 === 0 ? "east" : i % 3 === 1 ? "west" : "north",
    ok: i % 7 !== 0,
  });
}

const latencies = pluck(metrics, "latency");
let maxLatency = 0;
for (const latency of latencies) {
  if (latency > maxLatency) maxLatency = latency;
}
let eastCount = 0;
let failed = 0;
for (const metric of metrics) {
  if (get(metric, "region") === "east") eastCount++;
  if (!get(metric, "ok")) failed++;
}
const maybeId = firstPresent<number>([null, undefined, 42, 9]);
const maybeText = firstPresent<string>([undefined, null]);
console.log("metrics", metrics.length, "latencySum", sumNumericField(metrics, "latency"));
console.log("retrySum", sumNumericField(metrics, "retries"), "maxLatency", maxLatency, "east", eastCount);
console.log("failed", failed, "maybeId", maybeId === null ? -1 : maybeId, "textNull", maybeText === null);
console.log("idSum", sumNumericField(metrics, "id"), "pluckLen", latencies.length);
