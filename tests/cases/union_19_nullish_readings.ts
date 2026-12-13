// Tests numeric aggregation with nullish coalescing: null readings are handled with ?? 0, while counting the missing ones.
type Reading = number | null;

interface Sample {
  sensor: string;
  values: Reading[];
}

const samples: Sample[] = [
  { sensor: "temp", values: [21, null, 22, 19, null, 23] },
  { sensor: "load", values: [null, null, 4, 6, 8, null] },
  { sensor: "rpm", values: [0, 0, null, 1200, 1180, 0] },
];
let nulls = 0;
let values = 0;
let grandSum = 0;
let report = "";
for (const sample of samples) {
  let sum = 0;
  let count = 0;
  let min = 1e9;
  let max = -1e9;
  for (const reading of sample.values) {
    values++;
    sum += reading ?? 0;
    if (reading === null) {
      nulls++;
      continue;
    }
    count++;
    if (reading < min) min = reading;
    if (reading > max) max = reading;
  }
  grandSum += sum;
  const avg = count > 0 ? sum / count : 0;
  const span = count > 0 ? max - min : 0;
  const minText = count > 0 ? "" + min : "na";
  const maxText = count > 0 ? "" + max : "na";
  const line = sample.sensor + ":sum=" + sum + ",avg=" + avg + ",min=" + minText + ",max=" + maxText + ",span=" + span;
  report = report.length === 0 ? line : report + " | " + line;
}
console.log("samples", samples.length, "values", values, "nulls", nulls, "grandSum", grandSum);
console.log(report);
console.log("null-share", nulls / values, "all-nonempty", samples.every((s) => s.values.length > 0));
