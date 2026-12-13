// Test a pipeline made of an array of functions: each stage is a closure capturing its config and runs in order.
type Stage = (n: number) => number;

function makeStage(factor: number, delta: number, cap: number): Stage {
  return (n: number): number => {
    let value = n * factor + delta;
    if (value > cap) value = cap;
    if (value < 0) value = 0;
    return value;
  };
}

function runPipeline(stages: Stage[], input: number): number {
  let value = input;
  for (const stage of stages) {
    value = stage(value);
  }
  return value;
}

const ingest: Stage[] = [makeStage(2, 1, 100), makeStage(3, -2, 250), makeStage(1, 5, 200)];
const cleanup: Stage[] = [makeStage(1, -3, 500), makeStage(2, 0, 20), makeStage(1, 1, 20)];

let ingestSum = 0;
let cleanupSum = 0;
let max = 0;
const pairs: string[] = [];
for (let i = 1; i <= 15; i++) {
  const a = runPipeline(ingest, i);
  const b = runPipeline(cleanup, a);
  ingestSum += a;
  cleanupSum += b;
  if (b > max) max = b;
  if (i <= 5) pairs.push(String(a) + ">" + String(b));
}
const overflow = runPipeline(ingest, 1000);
const floored = runPipeline(cleanup, 2);
console.log("ingest", ingestSum, "cleanup", cleanupSum, "max", max);
console.log("pairs", pairs.join(","));
console.log("overflow", overflow, "floored", floored);
console.log("ordered", ingest.length === 3 && cleanup.length === 3);
