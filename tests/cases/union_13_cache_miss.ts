// Tests cache misses: use undefined to mean no cache, and count hits and backfills separately.
interface CacheEntry {
  key: string;
  value: number;
  uses: number;
}

const cache: CacheEntry[] = [];

function peek(key: string): CacheEntry | undefined {
  for (const entry of cache) {
    if (entry.key === key) return entry;
  }
  return undefined;
}

function compute(key: string, seq: number): number {
  return (seq * 37 + key.length * 11) % 1000;
}

const requests = ["a", "bb", "a", "ccc", "bb", "a", "dd", "ccc", "e", "a", "dd", "ff"];
let hits = 0;
let misses = 0;
let resultSum = 0;
let trace = "";
for (let i = 0; i < requests.length; i++) {
  const key = requests[i];
  const entry = peek(key);
  if (entry === undefined) {
    misses++;
    const value = compute(key, i);
    cache.push({ key: key, value: value, uses: 1 });
    resultSum += value;
    const piece = "miss:" + key + "=" + value;
    trace = trace.length === 0 ? piece : trace + "," + piece;
  } else {
    hits++;
    entry.uses++;
    resultSum += entry.value;
    const piece = "hit:" + key + "@" + entry.uses;
    trace = trace.length === 0 ? piece : trace + "," + piece;
  }
}
const hitRate = hits / requests.length;
let useTotal = 0;
for (const entry of cache) useTotal += entry.uses;
const aEntry = peek("a");
const aUses = aEntry === undefined ? -1 : aEntry.uses;
console.log("requests", requests.length, "hits", hits, "misses", misses, "hitRate", hitRate);
console.log("resultSum", resultSum, "keys", cache.length, "useTotal", useTotal);
console.log(trace);
console.log("steady", hits > misses, "a-uses", aUses);
