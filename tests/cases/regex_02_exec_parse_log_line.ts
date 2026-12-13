// Test re.exec and groups: parse each line of an access log and extract the time, level, module, and elapsed time.
interface Entry {
  time: string;
  level: string;
  module: string;
  ms: number;
}

const lineRe = /^\[(\d{2}:\d{2}:\d{2})\] (INFO|WARN|ERROR) (\w+): .* took (\d+)ms$/;

function parse(line: string): Entry | null {
  const m = lineRe.exec(line);
  if (m === null) {
    return null;
  }
  return { time: m[1], level: m[2], module: m[3], ms: Number(m[4]) };
}

const lines: string[] = [
  "[09:15:02] INFO auth: login ok took 35ms",
  "[09:15:07] WARN db: slow query took 1820ms",
  "garbage line without structure",
  "[09:16:44] ERROR gateway: upstream timeout took 30000ms",
  "[09:17:00] DEBUG cache: miss took 2ms",
  "[09:17:31] INFO auth: logout took 12ms",
];

let total = 0;
let parsed = 0;
let slowest = "";
let slowestMs = -1;
for (const line of lines) {
  const e = parse(line);
  if (e === null) {
    console.log("skip:", line);
    continue;
  }
  parsed++;
  total += e.ms;
  if (e.ms > slowestMs) {
    slowestMs = e.ms;
    slowest = e.module;
  }
  console.log(e.time, e.level, e.module, e.ms);
}
console.log("parsed", parsed, "total ms", total, "slowest", slowest, slowestMs);

const m2 = lineRe.exec(lines[1]);
if (m2) {
  console.log(m2.length, m2.index, m2[0].length, m2.input === lines[1]);
}
