// assert.deepStrictEqual / assert.strictEqual: the message Node builds for a failed comparison (a Myers diff of the
// inspected values; "Values have same structure but are not reference-equal" for strictEqual of equal objects)
import assert, { deepStrictEqual, strictEqual, AssertionError } from "node:assert";

function show(label: string, f: () => void): void {
  try { f(); console.log("--- " + label + " no throw"); } catch (e) {
    const err = e as AssertionError;
    console.log("--- " + label + " " + err.operator + " generated=" + String(err.generatedMessage));
    console.log(JSON.stringify(err.message));
  }
}

show("array one more", () => deepStrictEqual([4, 8, 15], [4, 8, 15, 16]));
show("nested", () => deepStrictEqual({ x: [1, { y: 2 }] }, { x: [1, { y: 3 }] }));
show("booleans", () => deepStrictEqual([true, false], [true, true]));
show("map", () => deepStrictEqual(new Map([["a", 1]]), new Map([["a", 2]])));
show("custom message", () => deepStrictEqual([1, 2, 3], [1, 2, 4], "mine"));
show("long arrays (skipped lines)", () => {
  const a: number[] = [], b: number[] = [];
  for (let i = 0; i < 12; i++) { a.push(i); b.push(i); }
  b[6] = 60;
  deepStrictEqual(a, b);
});
show("strictEqual same content", () => strictEqual([4, 8, 15], [4, 8, 15]));
show("strictEqual empty arrays", () => strictEqual([], []));
show("strictEqual objects", () => strictEqual({ a: 1 }, { a: 2 }));
show("strictEqual functions", () => strictEqual(function a() {}, function b() {}));
show("strictEqual custom message", () => strictEqual([4, 8, 15], [4, 8, 15], "mine"));
show("zero and -0", () => strictEqual(0, -0));
show("array zero and -0", () => deepStrictEqual([0], [-0]));
show("long numbers", () => strictEqual(12345678901, 12345678902));
show("short strings", () => strictEqual("abcd", "abce"));
show("long strings", () => strictEqual("a".repeat(40), "a".repeat(39) + "b"));
show("number and object", () => deepStrictEqual(1, { a: 1 }));
show("assert.strict deep", () => assert.strict.deepStrictEqual([1], [2]));

// a caller's message that is an Error is thrown as it is (not wrapped)
const own = new Error("own");
try { deepStrictEqual([1], [2], own); } catch (e) { console.log("--- error message", e === own, (e as Error).message); }
console.log("done");
