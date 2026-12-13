// Tests includes: filter log lines by keyword, count events of each kind, and build a list of matches.
interface Hit {
  lineNo: number;
  level: string;
  text: string;
}

function levelOf(line: string): string {
  if (line.includes("timeout") || line.includes("refused")) {
    return "error";
  }
  if (line.includes("slow") || line.includes("retry")) {
    return "warn";
  }
  return "info";
}

const lines: string[] = [
  "connect ok in 12ms",
  "connect timeout after 3000ms",
  "cache slow key=user:1",
  "connect refused port=5432",
  "flush ok rows=18",
  "retry attempt 2 scheduled",
  "worker idle",
  "connect timeout after 5000ms",
  "gc pause slow 120ms",
  "shutdown ok",
];

const hits: Hit[] = [];
let timeouts = 0;
let refused = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes("timeout")) {
    timeouts++;
  }
  if (line.includes("refused")) {
    refused++;
  }
  if (line.includes("timeout") || line.includes("refused") || line.includes("slow")) {
    hits.push({ lineNo: i + 1, level: levelOf(line), text: line });
  }
}
const labels: string[] = [];
let errorCount = 0;
let warnCount = 0;
for (let i = 0; i < hits.length; i++) {
  labels.push(hits[i].lineNo + ":" + hits[i].level + ":" + hits[i].text);
  if (hits[i].level === "error") {
    errorCount++;
  }
  if (hits[i].level === "warn") {
    warnCount++;
  }
}
console.log("lines", lines.length, "hits", hits.length, "timeout", timeouts, "refused", refused);
console.log("error", errorCount, "warn", warnCount);
console.log("labels", labels.join(" | "));
console.log("checks", "".includes(""), "connect ok".includes("ok"), lines[0].includes("OK"));
