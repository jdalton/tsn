// Test assert.throws and fail: a batch of input-validation functions; bad input should throw, good input should not.
import { throws, fail, AssertionError } from "node:assert";

// Input validation: parse a number, take a name, read a flag; all throw Error on failure
function parsePort(text: string): number {
  const n = Number(text);
  if (!(n > 0 && n < 65536)) throw new Error("端口不对: " + text);
  return n;
}

function pickName(key: string): string {
  if (key !== "host" && key !== "port") throw new Error("没有这个键: " + key);
  return key;
}

function pickFlag(key: string): boolean {
  if (key !== "debug") throw new Error("没有这个开关: " + key);
  return true;
}

// These all throw, so throws should let them all pass
throws(() => { parsePort("abc"); });
throws(() => { pickName("nope"); });
throws(() => { pickFlag("nope"); });
throws(() => { throw new Error("总是抛"); });
throws(() => { parsePort("abc"); }, "这行会抛");

// A block with a return value must also be passable to throws
throws(() => { return parsePort("abc"); });
throws(() => { return pickName("nope"); });
throws(() => { return pickFlag("nope"); });

// If it does not throw, throws errors, with the same message as Node
let report = "";
try {
  throws(() => { return; });
} catch (e) {
  const err = e as AssertionError;
  report += err.operator + " | " + err.message + " | " + String(err.generatedMessage) + "\n";
}
try {
  throws(() => { return; }, "少了要抛的错误");
} catch (e) {
  const err = e as AssertionError;
  report += err.operator + " | " + err.message + " | " + String(err.generatedMessage) + "\n";
}

// fail: mark it as failed directly
try {
  fail();
} catch (e) {
  const err = e as AssertionError;
  report += err.operator + " | " + err.message + " | " + String(err.generatedMessage) + "\n";
}
try {
  fail("这一项没通过");
} catch (e) {
  const err = e as AssertionError;
  report += err.operator + " | " + err.message + " | " + String(err.generatedMessage) + "\n";
}

let good = 0;
try {
  good = parsePort("8080");
  pickName("host");
  pickFlag("debug");
} catch (e) {
  good = -1;
}
console.log(report + "good " + good);
