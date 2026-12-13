// Regex workload: line-oriented log processing over a generated text file (~20 MB).
import { readFileSync } from "node:fs";

const path = process.argv[2] ?? "log.txt";
const text = readFileSync(path, "utf8");
const lines = text.split("\n");
const reLine = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}) \[(\w+)\] (\S+) (.*)$/;
const reIp = /\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g;
const reEmail = /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/gi;
const levels = new Map<string, number>();
let ipSum = 0;
let emails = 0;
let parsed = 0;
let redactedLen = 0;
for (const line of lines) {
  const m = reLine.exec(line);
  if (m === null) continue;
  parsed++;
  levels.set(m[7], (levels.get(m[7]) ?? 0) + 1);
  const msg = m[9];
  for (const ip of msg.matchAll(reIp)) ipSum += Number(ip[4]);
  const em = msg.match(reEmail);
  if (em !== null) emails += em.length;
  redactedLen += msg.replace(reEmail, "<email>").replace(/\d+/g, "#").length;
}
const keys = [...levels.keys()].sort();
for (const k of keys) console.log(k, levels.get(k));
console.log("parsed", parsed, "ipSum", ipSum, "emails", emails, "redactedLen", redactedLen);
