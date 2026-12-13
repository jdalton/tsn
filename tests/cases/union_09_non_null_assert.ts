// Tests the non-null assertion !: after confirming by length or a found result, take an element that must exist.
interface Task {
  id: string;
  weight: number;
}

interface Counter {
  key: string;
  total: number;
  seen: number;
}

function findCounter(counters: Counter[], key: string): Counter | undefined {
  for (const counter of counters) {
    if (counter.key === key) return counter;
  }
  return undefined;
}

function lookupTotal(counters: Counter[], key: string): number {
  const found = findCounter(counters, key);
  return found === undefined ? 0 : found.total;
}

function drain(stack: number[]): number {
  let sum = 0;
  for (let i = 0; i < stack.length; i++) {
    const top = stack[i]!;
    sum += top;
  }
  return sum;
}

const pending: Task[] = [
  { id: "a", weight: 3 },
  { id: "b", weight: 5 },
  { id: "c", weight: 2 },
  { id: "a", weight: 4 },
  { id: "d", weight: 7 },
  { id: "b", weight: 1 },
];

const totals: Counter[] = [];
const seen: Counter[] = [];
let processed = 0;
let totalWeight = 0;
for (let i = pending.length - 1; i >= 0; i--) {
  const task = pending[i]!;
  const foundTotal = findCounter(totals, task.id);
  if (foundTotal === undefined) {
    totals.push({ key: task.id, total: task.weight, seen: 1 });
  } else {
    foundTotal.total += task.weight;
    foundTotal.seen++;
  }
  const foundSeen = findCounter(seen, task.id);
  if (foundSeen === undefined) {
    seen.push({ key: task.id, total: 1, seen: 1 });
  } else {
    foundSeen.total++;
  }
  processed++;
  totalWeight += task.weight;
}

const orderedIds = ["a", "b", "c", "d"];
const firstId = orderedIds[0]!;
const lastId = orderedIds[orderedIds.length - 1]!;
const stackSum = drain([1, 2, 3, 4, 5, 6]);
const totalCount = totals.length;
console.log("processed", processed, "totalWeight", totalWeight, "stackSum", stackSum);
console.log("first", firstId, "last", lastId, "keys", totalCount);
console.log("a", lookupTotal(totals, "a"), "b", lookupTotal(totals, "b"), "missing", lookupTotal(totals, "z"));
const aSeen = findCounter(seen, "a");
const bSeen = findCounter(seen, "b");
console.log("seen-a", aSeen === undefined ? -1 : aSeen.total, "seen-b", bSeen === undefined ? -1 : bSeen.total);
