// Tests startsWith: route levels by log prefix, and count the lines and payload characters per prefix.
interface Bucket {
  name: string;
  count: number;
  chars: number;
}

function bucketIndex(line: string, buckets: Bucket[]): number {
  for (let i = 0; i < buckets.length; i++) {
    if (line.startsWith(buckets[i].name)) {
      return i;
    }
  }
  return -1;
}

const names: string[] = ["ERROR:", "WARN:", "INFO:", "DEBUG:"];
const lines: string[] = [
  "ERROR: db timeout",
  "INFO: server started",
  "WARN: disk 81% full",
  "DEBUG: cache warm",
  "ERROR: bad config",
  "INFO: request handled",
  "WARN: retry scheduled",
  "INFO: shutdown",
  "TRACE: unknown prefix",
  "ERRORS: not a real level",
];

const buckets: Bucket[] = [];
for (let i = 0; i < names.length; i++) {
  buckets.push({ name: names[i], count: 0, chars: 0 });
}
let unmatched = 0;
for (let i = 0; i < lines.length; i++) {
  const idx = bucketIndex(lines[i], buckets);
  if (idx < 0) {
    unmatched++;
    continue;
  }
  buckets[idx].count++;
  buckets[idx].chars += lines[i].length - buckets[idx].name.length;
}
const report: string[] = [];
let matched = 0;
for (let i = 0; i < buckets.length; i++) {
  const b = buckets[i];
  matched += b.count;
  report.push(b.name + "=" + b.count + "/" + b.chars);
}
console.log("lines", lines.length, "matched", matched, "unmatched", unmatched);
console.log("report", report.join(","));
console.log("emptyPrefix", lines[0].startsWith(""), "caseSensitive", lines[0].startsWith("error"));
console.log("offset", lines[1].startsWith("server", 6), "whole", lines[1].startsWith(lines[1]));
