// node:assert for v2: the callable assert (the default export, also what require("assert") gives) with Node's methods on it,
// AssertionError, assert.strict. Ported from v1's lib/node/assert.ts (the `__u` shapes: any values).
//
// Refused (`v2: … not supported yet`, never a message that differs from Node's): the message Node generates for a failed
// assert(value) / ok(value) without a message (it quotes the call's source line) and for a failed comparison of objects
// (Node prints a diff, also after a message of the caller's for deepStrictEqual / deepEqual / strictEqual). Failures between
// primitives, and other operators with a message of the caller's, are Node's.
import { inspect } from "./util.ts";
import { deepEq, isPrim } from "./internal/deep.ts";
import { codedTypeError, describeReceived } from "./internal/errors.ts";

declare function __tsn2_unsupported(what: string): never;

// SameValue (Object.is, not in v2 yet)
function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return a === b ? a !== 0 || 1 / a === 1 / b : a !== a && b !== b;
  return a === b;
}

export class AssertionError extends Error {
  actual: unknown;
  expected: unknown;
  generatedMessage: boolean;
  code: string;
  operator: string;
  constructor(options: { message?: unknown; actual?: unknown; expected?: unknown; operator?: string }) {
    super(options.message === undefined ? "Failed" : String(options.message));
    this.generatedMessage = false;
    this.code = "ERR_ASSERTION";
    this.actual = options.actual;
    this.expected = options.expected;
    this.operator = options.operator ?? "fail";
  }
  get name(): string {
    return "AssertionError";
  }
}

function newAssertionError(message: string, generated: boolean, actual: unknown, expected: unknown, operator: string): AssertionError {
  const e = new AssertionError({ message: message, actual: actual, expected: expected, operator: operator });
  e.generatedMessage = generated;
  return e;
}

function dynText(head: string, a: unknown, b: unknown, op: string): string {
  const x = inspect(a), y = inspect(b);
  if (x === y && !isPrim(a)) return "Values have same structure but are not reference-equal:\n\n" + x + "\n";
  return head + "\n\n" + x + " " + op + " " + y + "\n";
}

// ---- the message Node builds for a failed comparison (lib/internal/assert/assertion_error.js and
// lib/internal/assert/myers_diff.js, Node 24): an inspect of both sides, the lines aligned with a Myers diff, and every
// line that differs marked with + (actual) / - (expected) ----
// Node's inspectValue: { compact: false, depth: 1000, maxArrayLength: Infinity, showHidden: false, showProxy: false,
// sorted: true, customInspect: false, getters: true }. The runtime's inspector has no maxArrayLength / sorted / getters yet
// (util.inspect refuses them), so an array past 100 entries is elided, own keys keep the object's order and a getter is
// shown as [Getter] - the diff itself and everything else is Node's.
function inspectValue(v: unknown): string {
  return inspect(v, { compact: false, depth: 1000, customInspect: false, showHidden: false, showProxy: false });
}

const OP_DELETE = -1;   // a line only `expected` has
const OP_NOP = 0;       // a line both have
const OP_INSERT = 1;    // a line only `actual` has
const NOP_LINES_TO_COLLAPSE = 5;   // more than this many equal lines in a row: "... " and the first and last of them
const MAX_SHORT_STRING_LENGTH = 12;

interface Diff3 { ops: number[]; vals: string[] }

// myersDiff: the lines both sides have in common are aligned, the rest is an insert or a delete (the shortest edit script)
function areLinesEqual(a: string, b: string, comma: boolean): boolean {
  if (a === b) return true;
  // `checkCommaDisparity`: "{ a: 1 }" and "{" are the same line when the object's last entry lost its comma
  return comma && (a + "," === b || a === b + ",");
}

function myersDiff(actual: string[], expected: string[], comma: boolean): Diff3 {
  const an = actual.length, en = expected.length, max = an + en;
  const v = new Int32Array(2 * max + 1);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      const off = k + max;
      const prev = v[off - 1], next = v[off + 1];
      let x = k === -d || (k !== d && prev < next) ? next : prev + 1;
      let y = x - k;
      while (x < an && y < en && areLinesEqual(actual[x], expected[y], comma)) { x++; y++; }
      v[off] = x;
      if (x >= an && y >= en) return backtrack(trace, actual, expected, comma);
    }
  }
  return { ops: [], vals: [] };   // every diff level was exhausted: the two sides are equal (not reached from createErrDiff)
}

function backtrack(trace: Int32Array[], actual: string[], expected: string[], comma: boolean): Diff3 {
  const an = actual.length, en = expected.length, max = an + en;
  let x = an, y = en;
  const ops: number[] = [], vals: string[] = [];
  for (let d = trace.length - 1; d >= 0; d--) {
    const v = trace[d], k = x - y, off = k + max;
    const prevK = k === -d || (k !== d && v[off - 1] < v[off + 1]) ? k + 1 : k - 1;
    const prevX = v[prevK + max], prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      const line = actual[x - 1];
      ops.push(OP_NOP);
      vals.push(comma && line.charAt(line.length - 1) !== "," ? expected[y - 1] : line);
      x--; y--;
    }
    if (d > 0) {
      if (x > prevX) { ops.push(OP_INSERT); vals.push(actual[--x]); }
      else { ops.push(OP_DELETE); vals.push(expected[--y]); }
    }
  }
  return { ops: ops, vals: vals };
}

// the diff as Node prints it (walked in reverse: myersDiff collects the lines from the end)
function printMyersDiff(diff: Diff3, operator: string): { message: string; skipped: boolean } {
  let message = "", skipped = false, nopCount = 0;
  for (let i = diff.vals.length - 1; i >= 0; i--) {
    const op = diff.ops[i];
    const prevOp = i < diff.ops.length - 1 ? diff.ops[i + 1] : 99;
    // avoid grouping when only one line would have been grouped
    if (prevOp === OP_NOP && op !== prevOp) {
      if (nopCount === NOP_LINES_TO_COLLAPSE + 1) message += "  " + diff.vals[i + 1] + "\n";
      else if (nopCount === NOP_LINES_TO_COLLAPSE + 2) message += "  " + diff.vals[i + 2] + "\n  " + diff.vals[i + 1] + "\n";
      else if (nopCount >= NOP_LINES_TO_COLLAPSE + 3) { message += "...\n  " + diff.vals[i + 1] + "\n"; skipped = true; }
      nopCount = 0;
    }
    if (op === OP_INSERT) message += "+ " + diff.vals[i] + "\n";
    else if (op === OP_DELETE) message += "- " + diff.vals[i] + "\n";
    else if (op === OP_NOP) {
      if (nopCount < NOP_LINES_TO_COLLAPSE) message += "  " + diff.vals[i] + "\n";
      nopCount++;
    }
  }
  return { message: "\n" + message.trimEnd(), skipped: skipped };
}

// both sides inspected to a single line: "a !== b" when short, else both on their own line with a "^" under the difference
function getStackedDiff(actual: string, expected: string): string {
  let message = "\n+ " + actual + "\n- " + expected;
  const stringsLen = actual.length + expected.length;
  const err2 = process.stderr as any;   // a tty.WriteStream has `columns`; a pipe has not
  const maxTerminalLength = err2.isTTY ? err2.columns : 80;
  if (stringsLen <= maxTerminalLength) {
    let indicatorIdx = -1;
    for (let i = 0; i < actual.length; i++) {
      if (actual.charAt(i) !== expected.charAt(i)) { if (i >= 3) indicatorIdx = i; break; }
    }
    if (indicatorIdx !== -1) message += "\n" + " ".repeat(indicatorIdx + 2) + "^";
  }
  return message;
}

function getSimpleDiff(originalActual: unknown, actual: string, originalExpected: unknown, expected: string): { message: string; header: string } {
  let stringsLen = actual.length + expected.length;
  if (typeof originalActual === "string") stringsLen -= 2;   // the quotes
  if (typeof originalExpected === "string") stringsLen -= 2;
  if (stringsLen <= MAX_SHORT_STRING_LENGTH && (originalActual !== 0 || originalExpected !== 0)) return { message: actual + " !== " + expected, header: "" };
  return { message: getStackedDiff(actual, expected), header: "+ actual - expected" };
}

function isSimpleDiff(actual: unknown, actualLines: string[], expected: unknown, expectedLines: string[]): boolean {
  if (actualLines.length > 1 || expectedLines.length > 1) return false;
  return typeof actual !== "object" || actual === null || typeof expected !== "object" || expected === null;
}

// strictEqual of two objects / functions says "reference-equal" (checkOperator)
function checkOperator(actual: unknown, expected: unknown, operator: string): string {
  if (operator !== "strictEqual") return operator;
  const oo = typeof actual === "object" && actual !== null && typeof expected === "object" && expected !== null;
  if (oo || (typeof actual === "function" && typeof expected === "function")) return "strictEqualObject";
  return operator;
}

function operatorHead(operator: string, message: string | undefined): string {
  if (message) return message;
  if (operator === "deepStrictEqual") return "Expected values to be strictly deep-equal:";
  if (operator === "strictEqual") return "Expected values to be strictly equal:";
  if (operator === "strictEqualObject") return 'Expected "actual" to be reference-equal to "expected":';
  if (operator === "notIdentical") return "Values have same structure but are not reference-equal:";
  return "Assertion failed";
}

function createErrDiff(actual: unknown, expected: unknown, operator: string, message: string | undefined): string {
  operator = checkOperator(actual, expected, operator);
  let skipped = false, body = "", header = "+ actual - expected";
  const ia = inspectValue(actual), ie = inspectValue(expected);
  const la = ia.split("\n"), le = ie.split("\n");
  if (isSimpleDiff(actual, la, expected, le)) {
    const simple = getSimpleDiff(actual, la[0], expected, le[0]);
    body = simple.message; header = simple.header;
  } else if (ia === ie) {   // the same structure, a different reference
    operator = "notIdentical";
    header = "";
    if (la.length > 50) { body = la.slice(0, 50).join("\n") + "\n...}"; skipped = true; }
    else body = la.join("\n");
  } else {
    const diff = printMyersDiff(myersDiff(la, le, actual != null && typeof actual === "object"), operator);
    body = diff.message; skipped = diff.skipped;
  }
  return operatorHead(operator, message) + "\n" + header + (skipped ? "\n... Skipped lines" : "") + "\n" + body + "\n";
}

// The operators whose failure message Node builds with that diff, also after a message of the caller's
// (kMethodsWithCustomMessageDiff)
const DIFF_OPS = ["deepStrictEqual", "strictEqual"];

function failWith(text: string, message: unknown, actual: unknown, expected: unknown, operator: string): never {
  if (message instanceof Error) throw message;
  const objects = !isPrim(actual) || !isPrim(expected);
  if (DIFF_OPS.indexOf(operator) !== -1) {
    const custom = message === undefined ? undefined : String(message);
    throw newAssertionError(createErrDiff(actual, expected, operator, custom), message === undefined, actual, expected, operator);
  }
  // Node's message for the other operators is inspected with `sorted: true`, which the runtime's inspector lacks: an object
  // would come out in insertion order (a message that is not Node's), so those are refused
  if (objects && operator === "deepEqual") __tsn2_unsupported("assert.deepEqual's failure message for objects (Node prints their keys sorted)");
  if (message === undefined) {
    if (text === OK_TEXT) __tsn2_unsupported("assert." + (operator === "==" ? "ok" : operator) + "'s generated message (Node quotes the source line)");
    if (objects && operator !== "fail" && operator !== "match" && operator !== "doesNotMatch") {
      __tsn2_unsupported("assert." + operator + "'s generated message for objects");
    }
    throw newAssertionError(text, true, actual, expected, operator);
  }
  throw newAssertionError(String(message), false, actual, expected, operator);
}

const OK_TEXT = "The expression evaluated to a falsy value";

export function ok(value: unknown, message?: unknown): void {
  if (value) return;
  failWith(OK_TEXT, message, value, true, "==");
}

export function strictEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (sameValue(actual, expected)) return;
  failWith(dynText("Expected values to be strictly equal:", actual, expected, "!=="), message, actual, expected, "strictEqual");
}

export function notStrictEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (!sameValue(actual, expected)) return;
  failWith('Expected "actual" to be strictly unequal to: ' + inspect(actual), message, actual, expected, "notStrictEqual");
}

export function equal(actual: unknown, expected: unknown, message?: unknown): void {
  if (actual == expected || (actual !== actual && expected !== expected)) return;
  failWith(inspect(actual) + " == " + inspect(expected), message, actual, expected, "==");
}

export function notEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (!(actual == expected || (actual !== actual && expected !== expected))) return;
  failWith(inspect(actual) + " != " + inspect(expected), message, actual, expected, "!=");
}

export function deepStrictEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (deepEq(actual, expected, true)) return;
  failWith(dynText("Expected values to be strictly deep-equal:", actual, expected, "!=="), message, actual, expected, "deepStrictEqual");
}

export function notDeepStrictEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (!deepEq(actual, expected, true)) return;
  failWith('Expected "actual" not to be strictly deep-equal to: ' + inspect(expected), message, actual, expected, "notDeepStrictEqual");
}

export function deepEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (deepEq(actual, expected, false)) return;
  failWith(dynText("Expected values to be loosely deep-equal:", actual, expected, "!="), message, actual, expected, "deepEqual");
}

export function notDeepEqual(actual: unknown, expected: unknown, message?: unknown): void {
  if (!deepEq(actual, expected, false)) return;
  failWith('"actual" deepEqual "expected"', message, actual, expected, "notDeepEqual");
}

export function fail(message?: unknown): never {
  return failWith("Failed", message, undefined, undefined, "fail");
}

export function ifError(value: unknown): void {
  if (value === null || value === undefined) return;
  let m = "ifError got unwanted exception: ";
  if (typeof value === "object" && typeof (value as Error).message === "string") {
    const msg = (value as Error).message;
    m += msg.length === 0 && (value as Error).constructor ? (value as Error).constructor.name : msg;
  } else m += inspect(value);
  throw newAssertionError(m, false, value, null, "ifError");
}

function checkString(str: unknown, fnName: string): void {
  if (typeof str !== "string") throw codedTypeError("ERR_INVALID_ARG_TYPE", 'The "string" argument must be of type string. ' + describeReceived(str));
}

export function match(str: string, re: RegExp, message?: unknown): void {
  checkString(str, "match");
  if (re.test(str)) return;
  failWith("The input did not match the regular expression " + inspect(re) + ". Input:\n\n" + inspect(str) + "\n", message, str, re, "match");
}

export function doesNotMatch(str: string, re: RegExp, message?: unknown): void {
  checkString(str, "doesNotMatch");
  if (!re.test(str)) return;
  failWith("The input was expected to not match the regular expression " + inspect(re) + ". Input:\n\n" + inspect(str) + "\n", message, str, re, "doesNotMatch");
}

// throws / rejects validators: a RegExp (tested against String(error)), an Error class (instanceof), a validation object (each own
// key compared with deepStrictEqual, RegExp values tested against string properties) or a validation function (must return true).
function checkError(err: unknown, validator: unknown, fnName: string, message: unknown): void {
  if (validator instanceof RegExp) {
    if (validator.test(String(err))) return;
    failWith("The input did not match the regular expression " + inspect(validator) + ". Input:\n\n" + inspect(String(err)) + "\n",
      message, err, validator, fnName);
  }
  if (typeof validator === "function") {
    const proto = (validator as { prototype?: unknown }).prototype;
    if (proto !== undefined && typeof err === "object" && err !== null && err instanceof (validator as new () => object)) return;
    // an Error class the error is not an instance of: the error itself propagates (Node rethrows it)
    if (validator === Error || (proto !== undefined && proto instanceof Error)) throw err;
    if ((validator as (e: unknown) => unknown)(err) === true) return;
    failWith('The "validate" validation function is expected to return "true". Received false', message, err, validator, fnName);
  }
  if (typeof validator === "object" && validator !== null) {
    const rv = validator as Record<string, unknown>;
    const re = err as Record<string, unknown>;
    for (const k of Object.keys(validator)) {
      const want = rv[k];
      const got = isPrim(err) ? undefined : re[k];
      if (want instanceof RegExp && typeof got === "string") {
        if (want.test(got)) continue;
      } else if (deepEq(got, want, true)) continue;
      failWith(dynText("Expected values to be strictly deep-equal:", got, want, "!=="), message, err, validator, fnName);
    }
  }
}

function missing(fnName: string, message: unknown, what: string): never {
  const text = "Missing expected " + what + (typeof message === "string" ? ": " + message : ".");
  throw newAssertionError(text, false, undefined, undefined, fnName);
}

export function throws(block: () => unknown, validator?: unknown, message?: unknown): void {
  let threw = false;
  let err: unknown = undefined;
  try {
    block();
  } catch (e) {
    threw = true;
    err = e;
  }
  if (!threw) missing("throws", typeof validator === "string" ? validator : message, "exception");
  if (validator !== undefined && typeof validator !== "string") checkError(err, validator, "throws", message);
}

export function doesNotThrow(block: () => unknown, message?: unknown): void {
  try {
    block();
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    throw newAssertionError("Got unwanted exception" + (typeof message === "string" ? ": " + message : ".") + "\nActual message: \"" + m + "\"",
      false, e, undefined, "doesNotThrow");
  }
}

export async function rejects(promiseOrFn: unknown, validator?: unknown, message?: unknown): Promise<void> {
  let rejected = false;
  let err: unknown = undefined;
  try {
    await (typeof promiseOrFn === "function" ? (promiseOrFn as () => Promise<unknown>)() : promiseOrFn);
  } catch (e) {
    rejected = true;
    err = e;
  }
  if (!rejected) missing("rejects", typeof validator === "string" ? validator : message, "rejection");
  if (validator !== undefined && typeof validator !== "string") checkError(err, validator, "rejects", message);
}

export async function doesNotReject(promiseOrFn: unknown, message?: unknown): Promise<void> {
  try {
    await (typeof promiseOrFn === "function" ? (promiseOrFn as () => Promise<unknown>)() : promiseOrFn);
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    throw newAssertionError("Got unwanted rejection" + (typeof message === "string" ? ": " + message : ".") + "\nActual message: \"" + m + "\"",
      false, e, undefined, "doesNotReject");
  }
}

// assert(value[, message]) itself, with the methods on it (Node: module.exports = assert = ok)
function assertFn(value: unknown, message?: unknown): void {
  ok(value, message);
}

const methods = {
  ok: ok, equal: equal, notEqual: notEqual, strictEqual: strictEqual, notStrictEqual: notStrictEqual, deepEqual: deepEqual,
  notDeepEqual: notDeepEqual, deepStrictEqual: deepStrictEqual, notDeepStrictEqual: notDeepStrictEqual, fail: fail, ifError: ifError,
  match: match, doesNotMatch: doesNotMatch, throws: throws, doesNotThrow: doesNotThrow, rejects: rejects, doesNotReject: doesNotReject,
  AssertionError: AssertionError,
};

// assert.strict: the same with the loose comparisons replaced by the strict ones
function strictFn(value: unknown, message?: unknown): void {
  ok(value, message);
}
export const strict = Object.assign(strictFn, methods, {
  equal: strictEqual, notEqual: notStrictEqual, deepEqual: deepStrictEqual, notDeepEqual: notDeepStrictEqual,
}) as unknown as Record<string, unknown>;

const assert = Object.assign(assertFn, methods, { strict: strict });
(strict as Record<string, unknown>).strict = strict;

export default assert;
