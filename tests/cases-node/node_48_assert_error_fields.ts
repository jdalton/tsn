// Test the AssertionError thrown on assert failure: fields like operator, message, generatedMessage, and actual / expected.
import { equal, notEqual, strictEqual, notStrictEqual, fail, AssertionError } from "node:assert";

let report = "";

// Record the caught error on one line: operator | message | whether the message was generated
function record(e: unknown): void {
  const err = e as AssertionError;
  report += err.name + " " + err.operator + " | " + err.message + " | " + String(err.generatedMessage) + "\n";
}

try {
  strictEqual(2, 3);
} catch (e) {
  record(e);
}
try {
  strictEqual("up", "down");
} catch (e) {
  record(e);
}
try {
  strictEqual(true, false);
} catch (e) {
  record(e);
}
try {
  equal("a", "b");
} catch (e) {
  record(e);
}
try {
  notEqual(3, 3);
} catch (e) {
  record(e);
}
try {
  notStrictEqual("q", "q");
} catch (e) {
  record(e);
}
try {
  fail();
} catch (e) {
  record(e);
}
try {
  fail("手写的说明");
} catch (e) {
  record(e);
}

// The actual values in the fields
let actual = 0;
let expected = 0;
let code = "";
try {
  strictEqual(2, 3);
} catch (e) {
  const err = e as AssertionError;
  code = err.code;
  if (err.actual === 2) actual = 2;
  if (err.expected === 3) expected = 3;
}
console.log(report + "code " + code + " actual " + actual + " expected " + expected);

// If it is not an assertion error, its AssertionError fields must not be read
let caught = "";
try {
  throw new Error("别的错误");
} catch (e) {
  caught = e instanceof Error ? "plain Error" : "unknown";
}
console.log(caught);
