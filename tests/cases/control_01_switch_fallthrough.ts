// Test switch case fallthrough, the fall-through path when default is in the middle, and branches with no break at the end.
interface Bucket { weight: number; hits: number }

function weightOf(level: number): number {
  let weight = 0;
  switch (level) {
    case 0:
      weight += 1;
    case 1:
      weight += 10;
      break;
    default:
      weight += 100;
    case 2:
      weight += 1000;
      break;
    case 3:
      weight += 10000;
  }
  return weight;
}

function stageOf(code: string): string {
  let stage = "";
  switch (code) {
    case "new":
    case "queued":
      stage = "pending";
      break;
    case "running":
      stage = "active";
    case "retry":
      stage += "+retry";
      break;
    default:
      stage = "unknown";
  }
  return stage;
}

const buckets: Bucket[] = [
  { weight: 0, hits: 0 },
  { weight: 0, hits: 0 },
  { weight: 0, hits: 0 },
  { weight: 0, hits: 0 },
];
let total = 0;
let trace = "";
for (let level = 0; level <= 6; level++) {
  const w = weightOf(level);
  total += w;
  const idx = level % 4;
  buckets[idx].weight += w;
  buckets[idx].hits++;
  trace += level + ":" + w + "|";
}
console.log("trace", trace);
console.log("total", total);
console.log("bucket0", buckets[0].weight, buckets[0].hits);
console.log("bucket3", buckets[3].weight, buckets[3].hits);
console.log("stages", stageOf("new"), stageOf("queued"), stageOf("running"), stageOf("retry"), stageOf("done"));
