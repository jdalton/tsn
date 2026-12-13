// Test the assert/strict module: assertions in strict mode, named like assert but all comparisons are strict.
import { strict, equal, notEqual, strictEqual, notStrictEqual, deepStrictEqual, throws, fail, AssertionError } from "node:assert/strict";

// A report's several statistics, checked one by one
interface Row {
  name: string;
  count: number;
  ok: boolean;
}

const rows: Row[] = [
  { name: "requests", count: 120, ok: true },
  { name: "errors", count: 0, ok: true },
  { name: "retries", count: 3, ok: false },
];

// The module itself is also a function: strict(value) is the same as ok(value)
strict(rows.length > 0);
strict(rows[0].count);
strict(rows[0].name);

let checked = 0;
let failed = 0;
for (const row of rows) {
  equal(row.count >= 0, true);
  notEqual(row.name, "");
  strictEqual(row.name.length > 0, true);
  notStrictEqual(row.name, "unknown");
  checked++;
}

// deepEqual in strict mode is deepStrictEqual
const counts: number[] = [120, 0, 3];
const expected: number[] = [120, 0, 3];
deepStrictEqual(counts, expected);

// The failing item: equal is also strict in strict mode
try {
  equal(1, 2);
} catch (e) {
  const err = e as AssertionError;
  if (err.code === "ERR_ASSERTION") failed++;
}
try {
  fail("报表里有一条没过");
} catch (e) {
  const err = e as AssertionError;
  if (err.operator === "fail") failed++;
}
try {
  throws(() => { return; });
} catch (e) {
  const err = e as AssertionError;
  if (err.operator === "throws") failed++;
}

console.log("checked " + checked + ", failed " + failed + ", counts " + counts.join("/"));
