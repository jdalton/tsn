// Test functions as Map / Set keys: register metadata for a check function; the same function value is found, while a separately created identical function is not.
type Check = (v: unknown) => boolean;
type Leaf = [number, string];

const IS_STRING: Check = (v) => typeof v === "string";
const IS_NUMBER: Check = (v) => typeof v === "number";
function makeAlways(): Check {
  return (v) => true;
}

const leaves = new WeakMap<Check, Leaf>([
  [IS_STRING, [1, "string"]],
  [IS_NUMBER, [2, "number"]],
]);
const seen = new Set<Check>();

function describe(c: Check): string {
  const leaf = leaves.get(c);
  return leaf === undefined ? "custom" : leaf[0] + ":" + leaf[1];
}

const a1 = makeAlways();
const a2 = makeAlways();
leaves.set(a1, [9, "always"]);
for (const c of [IS_STRING, a1, IS_STRING, a2, IS_NUMBER, a1]) seen.add(c);
console.log(describe(IS_STRING), describe(IS_NUMBER), describe(a1), describe(a2), describe((v) => typeof v === "string"));
console.log(seen.size, seen.has(a1), seen.has(a2), seen.has(makeAlways()), leaves.has(IS_NUMBER), leaves.delete(IS_NUMBER), leaves.has(IS_NUMBER));
let hits = 0;
for (const c of seen) if (c("text")) hits++;
console.log(hits, IS_STRING(1), IS_NUMBER(1));
