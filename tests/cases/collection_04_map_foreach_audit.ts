// Test Map.forEach: audit error counts and average latency per service.
interface Outcome {
  service: string;
  ok: boolean;
  ms: number;
}

const services: string[] = ["auth", "billing", "search", "worker"];
const outcomes: Outcome[] = [];
for (let i = 0; i < 48; i++) {
  outcomes.push({
    service: services[i % services.length],
    ok: i % 5 !== 0,
    ms: 10 + ((i * 23) % 120),
  });
}

const errors = new Map<string, number>();
const latency = new Map<string, number>();
const calls = new Map<string, number>();
for (const outcome of outcomes) {
  errors.set(outcome.service, (errors.get(outcome.service) ?? 0) + (outcome.ok ? 0 : 1));
  latency.set(outcome.service, (latency.get(outcome.service) ?? 0) + outcome.ms);
  calls.set(outcome.service, (calls.get(outcome.service) ?? 0) + 1);
}

const order: string[] = [];
let totalErrors = 0;
let totalLatency = 0;
errors.forEach((count, service) => {
  order.push(service);
  totalErrors += count;
});
latency.forEach((ms) => {
  totalLatency += ms;
});
console.log("order " + order.join(","));
console.log("errors " + totalErrors + " latency " + totalLatency);

calls.forEach((n, service) => {
  const bad = errors.get(service) ?? 0;
  const totalMs = latency.get(service) ?? 0;
  const rate = (bad / n) * 100;
  console.log("service " + service + " calls " + n + " err " + bad + " rate " + rate.toFixed(1) + " avg " + (totalMs / n).toFixed(1));
});

let worstService = "";
let worstRate = -1;
calls.forEach((n, service) => {
  const bad = errors.get(service) ?? 0;
  const rate = bad / n;
  if (rate > worstRate) {
    worstRate = rate;
    worstService = service;
  }
});
console.log("worst " + worstService + " " + (worstRate * 100).toFixed(1) + "%");
console.log("services " + calls.size + " avg all " + (totalLatency / outcomes.length).toFixed(1));
