// Tests in narrowing: two object shapes distinguished by a values field and an optional tags field.
interface SingleMetric {
  name: string;
  value: number;
  tags?: string[];
}

interface BatchMetric {
  name: string;
  values: number[];
  tags: string[];
}

type Metric = SingleMetric | BatchMetric;

function isBatch(metric: Metric): metric is BatchMetric {
  return "values" in metric;
}

const metrics: Metric[] = [
  { name: "cpu", value: 41, tags: ["host-a"] },
  { name: "latency", values: [12, 18, 25, 31], tags: ["api", "p99"] },
  { name: "memory", value: 512 },
  { name: "requests", values: [3, 5, 8, 13, 21], tags: ["edge"] },
  { name: "errors", value: 2, tags: ["api"] },
  { name: "queue", values: [0, 1, 1, 2], tags: [] },
];

let singleCount = 0;
let batchCount = 0;
let taggedCount = 0;
let tagTotal = 0;
let singleSum = 0;
let batchSum = 0;
let longNames = "";
for (const metric of metrics) {
  if (isBatch(metric)) {
    batchCount++;
    for (const v of metric.values) batchSum += v;
  } else {
    singleCount++;
    singleSum += metric.value;
    if ("tags" in metric) taggedCount++;
  }
  if (metric.tags !== undefined) tagTotal += metric.tags.length;
  if (metric.name.length > 5) {
    longNames = longNames.length === 0 ? metric.name : longNames + "," + metric.name;
  }
}
console.log("metrics", metrics.length, "single", singleCount, "batch", batchCount);
console.log("singleSum", singleSum, "batchSum", batchSum);
console.log("tagged", taggedCount, "tagTotal", tagTotal, "long", longNames);
