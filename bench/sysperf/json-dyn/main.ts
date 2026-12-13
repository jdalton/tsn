// JSON workload, dynamic values: the same input as bench/compare/sys/json (data.json), parsed to `any`, walked, stringified back.
import { readFileSync } from "node:fs";

const path = process.argv[2] ?? "data.json";
const text = readFileSync(path, "utf8");
let total = 0;
let outLen = 0;
for (let round = 0; round < 3; round++) {
  const data: any = JSON.parse(text);
  let active = 0;
  let tagChars = 0;
  let scoreSum = 0;
  for (const it of data) {
    if (it.active) active++;
    for (const t of it.tags) tagChars += t.length;
    scoreSum += it.meta.score;
  }
  total += active + tagChars + scoreSum;
  const back = JSON.stringify(data);
  outLen += back.length;
  if (round === 0) console.log("items", data.length, "active", active, "tagChars", tagChars, "scoreSum", scoreSum);
}
console.log("total", total, "stringified", outLen, "same", outLen === text.length * 3);
