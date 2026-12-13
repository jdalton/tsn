// The deep-equality comparison behind assert.deepEqual / deepStrictEqual / notDeepEqual and util.isDeepStrictEqual (Node has one
// implementation, lib/internal/util/comparisons.js). Ported from v1's lib/node/util+deep.ts.
//
// Rules (Node's comparison): strict = Object.is plus the same prototype, loose = == on primitives; arrays element by element;
// objects by their own enumerable string keys; byte views, ArrayBuffer, Map (keys by identity first, then deep), Set, Date,
// RegExp (source, flags, lastIndex), Error (name and message).
import { Buffer } from "../buffer.ts";
import { Uint8Array, ArrayBuffer, DataView } from "./bytes.ts";

// SameValue (Object.is, not in v2 yet)
function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return a === b ? a !== 0 || 1 / a === 1 / b : a !== a && b !== b;
  return a === b;
}

export function isPrim(v: unknown): boolean {
  return v === null || (typeof v !== "object" && typeof v !== "function");
}


function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function viewBytes(v: ArrayBufferView): Uint8Array {
  return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}

function looseEq(a: unknown, b: unknown): boolean {
  // == between primitives (NaN == NaN counts as equal, like Node's deepEqual)
  if (typeof a === "number" && typeof b === "number") return a === b || (a !== a && b !== b);
  return a == b;
}

// Node's isDeepStrictEqual (strict) / isDeepEqual (loose).
//
// Node decides by kind first and then compares the prototypes (lib/internal/util/comparisons.js: both are JS objects of the same
// class), which is what tells a Buffer from a bare Uint8Array or a null-prototype object from `{}`. This runtime can only read the
// prototype of the values it keeps as plain structs — Object.getPrototypeOf of a Map, a Set or an interface object held in a
// dynamic value stops the program — so the prototype check happens where it is available (the plain-object path; there it is the
// only thing that separates a null-prototype object from `{}`), and the kind checks below take its place for the other kinds.
// Buffer-ness is compared explicitly (Buffer.isBuffer), and for byte views of the same kind the bytes decide.
export function deepEq(a: unknown, b: unknown, strict: boolean): boolean {
  if (strict ? sameValue(a, b) : a === b) return true;
  if (isPrim(a) || isPrim(b)) {
    if (strict) return false;
    return isPrim(a) && isPrim(b) && looseEq(a, b);
  }
  if (typeof a === "function" || typeof b === "function") return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!deepEq(a[i], b[i], strict)) return false;
    return true; // (extra non-index keys on arrays are not compared)
  }
  if (Array.isArray(b)) return false;
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!(ArrayBuffer.isView(a) && ArrayBuffer.isView(b))) return false;
    // A Buffer is a Uint8Array subclass in Node, so strict equality tells them apart (this is Node's prototype rule).
    if (strict && Buffer.isBuffer(a) !== Buffer.isBuffer(b)) return false;
    if (a instanceof DataView || b instanceof DataView) {
      if (!(a instanceof DataView && b instanceof DataView)) return false;
    }
    return bytesEqual(viewBytes(a), viewBytes(b));
  }
  if (a instanceof ArrayBuffer || b instanceof ArrayBuffer) {
    if (!(a instanceof ArrayBuffer && b instanceof ArrayBuffer)) return false;
    return bytesEqual(new Uint8Array(a), new Uint8Array(b));
  }
  if (a instanceof Date || b instanceof Date) {
    if (!(a instanceof Date) || !(b instanceof Date)) return false;
    return a.getTime() === b.getTime() || (a.getTime() !== a.getTime() && b.getTime() !== b.getTime());
  }
  if (a instanceof RegExp || b instanceof RegExp) {
    if (!(a instanceof RegExp) || !(b instanceof RegExp)) return false;
    const ra = a as RegExp, rb = b as RegExp;
    return ra.source === rb.source && ra.flags === rb.flags && ra.lastIndex === rb.lastIndex;
  }
  if (a instanceof Error || b instanceof Error) {
    if (!(a instanceof Error) || !(b instanceof Error)) return false;
    const ea = a as Error, eb = b as Error;
    return ea.message === eb.message && ea.name === eb.name;
  }
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map && b instanceof Map) || a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (b.has(k)) {
        if (!deepEq(v, b.get(k), strict)) return false;
        continue;
      }
      if (isPrim(k)) return false;
      let found = false;
      for (const [k2, v2] of b) {
        if (!a.has(k2) && deepEq(k, k2, strict) && deepEq(v, v2, strict)) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set && b instanceof Set) || a.size !== b.size) return false;
    for (const v of a) {
      if (b.has(v)) continue;
      if (isPrim(v)) return false;
      let found = false;
      for (const v2 of b) {
        if (!a.has(v2) && deepEq(v, v2, strict)) {
          found = true;
          break;
        }
      }
      if (!found) return false;
    }
    return true;
  }
  if (strict && !samePrototype(a, b)) return false;
  return keysEq(a, b, strict);
}

// Whether two values have the same prototype.
function samePrototype(a: unknown, b: unknown): boolean {
  return Object.getPrototypeOf(a) === Object.getPrototypeOf(b);
}

// own enumerable string keys
function keysEq(a: unknown, b: unknown, strict: boolean): boolean {
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  for (const k of ka) {
    if (!Object.hasOwn(b as object, k)) return false;
    if (!deepEq(ra[k], rb[k], strict)) return false;
  }
  return true;
}

