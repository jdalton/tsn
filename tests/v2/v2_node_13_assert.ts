// node:assert, node:assert/strict, node:util/types, util.isDeepStrictEqual (v2 built-in modules)
import assert, { AssertionError, strictEqual, deepStrictEqual, throws } from "node:assert";
import strict from "node:assert/strict";
import * as types from "node:util/types";
import { isDeepStrictEqual, types as utypes } from "node:util";

function report(f: () => void): void {
  try {
    f();
    console.log("ok");
  } catch (e) {
    const err = e as AssertionError;
    console.log(err.name, err.code, err.operator, err.generatedMessage, JSON.stringify(err.message));
  }
}
report(() => assert(1 === 1));
report(() => assert(0, "zero"));
report(() => assert.ok("", "empty string"));
report(() => strictEqual(1, 2));
report(() => strictEqual("a", "a"));
report(() => assert.equal(1, "1"));
report(() => assert.notEqual(1, 2));
report(() => deepStrictEqual({ a: [1, 2], b: new Map([[1, { c: 2 }]]) }, { a: [1, 2], b: new Map([[1, { c: 2 }]]) }));
report(() => deepStrictEqual("a", "b", "strings differ"));
report(() => assert.deepEqual({ a: 1 }, { a: "1" }));
report(() => assert.notDeepStrictEqual({ a: 1 }, { a: 1 }, new RangeError("own error")));
report(() => throws(() => { throw new TypeError("bad"); }, TypeError));
report(() => throws(() => { throw new TypeError("bad"); }, /bad/));
report(() => throws(() => { throw new TypeError("bad"); }, { name: "TypeError", message: "bad" }));
report(() => throws(() => {}));
report(() => assert.doesNotThrow(() => { throw new Error("boom"); }));
report(() => assert.match("abc", /b/));
report(() => assert.fail("nope"));
report(() => assert.ifError(null));
report(() => strict.equal(1, 1));
report(() => strict.deepEqual(1, "1", "strict deep"));
report(() => assert.notStrictEqual(NaN, NaN));
report(() => strictEqual("x", "y", "custom"));
report(() => assert.deepEqual(1, 2, "loose"));
report(() => assert.equal(1, 2, "eq"));
report(() => assert.notEqual(1, 1, "neq"));
report(() => strict(true));
console.log(typeof assert.strict, assert.strict === strict, typeof AssertionError);

console.log(types.isDate(new Date()), types.isRegExp(/x/), types.isMap(new Map()), types.isSet(new Set()), types.isPromise(Promise.resolve(1)));
console.log(types.isProxy(new Proxy({}, {})), types.isProxy({}), types.isNativeError(new RangeError("r")), types.isNativeError({ message: "m" }));
console.log(types.isArrayBuffer(new ArrayBuffer(2)), types.isAnyArrayBuffer(new ArrayBuffer(2)), types.isTypedArray(new Uint8Array(1)), types.isTypedArray(new DataView(new ArrayBuffer(1))));
console.log(types.isDataView(new DataView(new ArrayBuffer(1))), types.isUint8Array(Buffer.alloc(1)), types.isFloat64Array(new Float64Array(1)), types.isArrayBufferView(new Int16Array(1)), types.isSharedArrayBuffer(new ArrayBuffer(1)));
console.log(types.isWeakMap(new WeakMap()), types.isWeakSet(new WeakSet()), types.isMap({}), utypes.isDate(new Date()));
console.log(isDeepStrictEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), isDeepStrictEqual([1], ["1"]), isDeepStrictEqual(new Set([1, 2]), new Set([2, 1])));
