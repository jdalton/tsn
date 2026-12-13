// Test a Record<string, number> config dictionary: missing metrics are treated as 0 and a weighted score is computed.
const weights: Record<string, number> = {};
weights["cpu"] = 0.35;
weights["memory"] = 0.25;
weights["disk"] = 0.2;
weights["latency"] = 0.15;
weights["errors"] = 0.05;

const metrics: Record<string, number> = {
  cpu: 82,
  memory: 91,
  disk: 47,
  latency: 12,
};

const names: string[] = Object.keys(weights);
let score = 0;
let totalWeight = 0;
const missing: string[] = [];
for (const name of names) {
  const weight = weights[name];
  totalWeight += weight;
  if (!(name in metrics)) {
    missing.push(name);
    continue;
  }
  const value = metrics[name];
  const contribution = value * weight;
  score += contribution;
  console.log("metric " + name + " value " + value + " weight " + weight + " add " + contribution.toFixed(2));
}

console.log("names " + names.join(","));
console.log("missing " + missing.join(",") + " count " + missing.length);
console.log("score " + score.toFixed(2) + " totalWeight " + totalWeight.toFixed(2));

let over = 0;
let under = 0;
for (const name of Object.keys(metrics)) {
  if (metrics[name] >= 80) {
    over++;
  } else {
    under++;
  }
}
console.log("metrics " + Object.keys(metrics).length + " over " + over + " under " + under);

metrics["errors"] = 3;
let fixed = 0;
for (const name of names) {
  if (name in metrics) fixed++;
}
console.log("covered " + fixed + " errors " + metrics["errors"] + " cpu " + metrics["cpu"]);
console.log("missing total " + (totalWeight * 100).toFixed(0) + "% weight present");
