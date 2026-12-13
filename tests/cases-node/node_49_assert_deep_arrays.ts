// Test assert on arrays: strictEqual compares by reference (fails even with identical content), deepStrictEqual compares element by element.
import { strictEqual, deepStrictEqual, AssertionError } from "node:assert";

let report = "";

// Record one line: operator | the first segment of the message (only the first line of the message's newlines is kept)
function record(e: unknown): void {
  const err = e as AssertionError;
  const firstLine = err.message.split("\n")[0];
  report += err.operator + " | " + firstLine + "\n";
}

// Numbers split out of a CSV, compared element by element with the expected array
function toNumbers(text: string): number[] {
  const out: number[] = [];
  for (const part of text.split(",")) out.push(Number(part));
  return out;
}

const got = toNumbers("4,8,15");
const want: number[] = [4, 8, 15];
deepStrictEqual(got, want);
const first: number[] = [4];
deepStrictEqual(toNumbers("4"), first);

// Arrays of numbers, strings, and booleans all compare fine
const empty: number[] = [];
const emptyWant: number[] = [];
deepStrictEqual(empty, emptyWant);
const names: string[] = ["ann", "bob"];
const namesWant: string[] = ["ann", "bob"];
deepStrictEqual(names, namesWant);
const flags: boolean[] = [true, false, true];
const flagsWant: boolean[] = [true, false, true];
deepStrictEqual(flags, flagsWant);

// Single numbers, strings, and booleans also go through deepStrictEqual
deepStrictEqual(7, 7);
deepStrictEqual("x", "x");
deepStrictEqual(true, true);

// Arrays with different content: deepStrictEqual errors, and the first line of the message matches Node's
const longer: number[] = [4, 8, 15, 16];
try {
  deepStrictEqual(got, longer);
} catch (e) {
  record(e);
}

// strictEqual compares by reference: same content but a different array also errors
const copy: number[] = [4, 8, 15];
try {
  strictEqual(got, copy);
} catch (e) {
  record(e);
}
try {
  strictEqual(empty, emptyWant);
} catch (e) {
  record(e);
}

// Same for string and boolean arrays: same content but different reference errors
const namesCopy: string[] = ["ann", "bob"];
try {
  strictEqual(names, namesCopy);
} catch (e) {
  record(e);
}
const flagsCopy: boolean[] = [true, false, true];
try {
  strictEqual(flags, flagsCopy);
} catch (e) {
  record(e);
}

// If it really is the same array, it passes
strictEqual(got, got);
strictEqual(names, names);
strictEqual(flags, flags);

// Number edge cases: NaN and NaN are equal, 0 and -0 are not equal under strict comparison
const notANumber = Number("不是数字");
deepStrictEqual(notANumber, NaN);
const nanList: number[] = [notANumber];
const nanList2: number[] = [NaN];
deepStrictEqual(nanList, nanList2);
let zeroMismatch = false;
try {
  strictEqual(0, -0);
} catch (e) {
  zeroMismatch = true;
}
const zeros: number[] = [0];
const negZeros: number[] = [-0];
let listZeroMismatch = false;
try {
  deepStrictEqual(zeros, negZeros);
} catch (e) {
  listZeroMismatch = true;
}
console.log(report + "arrays ok " + String(got.length) + " zero " + String(zeroMismatch) + "/" + String(listZeroMismatch));
