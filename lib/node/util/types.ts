// node:util/types for v2: the checks read the runtime's object kind (rt TSN2_K_*), as Node's read V8's internal type, so a
// Proxy of a Map is a Proxy and not a Map. Kinds the runtime does not tell apart say `v2: … not supported yet`.
declare function __tsn2_is_sab(v: unknown): boolean;
declare function __tsn2_kind(v: unknown): number;
declare function __tsn2_ta_ek(v: unknown): number;
declare function __tsn2_unsupported(what: string): never;

const K_FUNC = 1, K_MAP = 4, K_SET = 5, K_ERROR = 6, K_PROXY = 8, K_WEAKMAP = 10, K_WEAKSET = 11, K_DATE = 12, K_WEAKREF = 13,
  K_REGEXP = 14, K_MODNS = 15, K_ABUF = 20, K_BYTES = 21, K_PROMISE = 0x46, K_GEN = 0x47;

function ek(v: unknown): number {
  return __tsn2_kind(v) === K_BYTES ? __tsn2_ta_ek(v) : -1;
}

export function isProxy(v: unknown): boolean { return __tsn2_kind(v) === K_PROXY; }
export function isPromise(v: unknown): boolean { return __tsn2_kind(v) === K_PROMISE; }
export function isGeneratorObject(v: unknown): boolean { return __tsn2_kind(v) === K_GEN; }
export function isMap(v: unknown): boolean { return __tsn2_kind(v) === K_MAP; }
export function isSet(v: unknown): boolean { return __tsn2_kind(v) === K_SET; }
export function isWeakMap(v: unknown): boolean { return __tsn2_kind(v) === K_WEAKMAP; }
export function isWeakSet(v: unknown): boolean { return __tsn2_kind(v) === K_WEAKSET; }
export function isWeakRef(v: unknown): boolean { return __tsn2_kind(v) === K_WEAKREF; }
export function isDate(v: unknown): boolean { return __tsn2_kind(v) === K_DATE; }
export function isRegExp(v: unknown): boolean { return __tsn2_kind(v) === K_REGEXP; }
export function isNativeError(v: unknown): boolean { return __tsn2_kind(v) === K_ERROR; }
export function isModuleNamespaceObject(v: unknown): boolean { return __tsn2_kind(v) === K_MODNS; }
export function isArrayBuffer(v: unknown): boolean { return __tsn2_kind(v) === K_ABUF && !__tsn2_is_sab(v); }
export function isAnyArrayBuffer(v: unknown): boolean { return __tsn2_kind(v) === K_ABUF; }
export function isSharedArrayBuffer(v: unknown): boolean { return __tsn2_is_sab(v); }
export function isArrayBufferView(v: unknown): boolean { return __tsn2_kind(v) === K_BYTES; }
export function isDataView(v: unknown): boolean { return ek(v) === 11; }
export function isTypedArray(v: unknown): boolean { const e = ek(v); return e >= 0 && e !== 11; }
export function isInt8Array(v: unknown): boolean { return ek(v) === 0; }
export function isUint8Array(v: unknown): boolean { return ek(v) === 1; }
export function isUint8ClampedArray(v: unknown): boolean { return ek(v) === 2; }
export function isInt16Array(v: unknown): boolean { return ek(v) === 3; }
export function isUint16Array(v: unknown): boolean { return ek(v) === 4; }
export function isInt32Array(v: unknown): boolean { return ek(v) === 5; }
export function isUint32Array(v: unknown): boolean { return ek(v) === 6; }
export function isFloat32Array(v: unknown): boolean { return ek(v) === 7; }
export function isFloat64Array(v: unknown): boolean { return ek(v) === 8; }
export function isBigInt64Array(v: unknown): boolean { return ek(v) === 9; }
export function isBigUint64Array(v: unknown): boolean { return ek(v) === 10; }

function notYet(what: string): never {
  return __tsn2_unsupported("util.types." + what);
}
export function isMapIterator(v: unknown): boolean { return notYet("isMapIterator"); }
export function isSetIterator(v: unknown): boolean { return notYet("isSetIterator"); }
export function isAsyncFunction(v: unknown): boolean { return __tsn2_kind(v) === K_FUNC ? notYet("isAsyncFunction") : false; }
export function isGeneratorFunction(v: unknown): boolean { return __tsn2_kind(v) === K_FUNC ? notYet("isGeneratorFunction") : false; }
export function isBoxedPrimitive(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isBoxedPrimitive") : false; }
export function isNumberObject(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isNumberObject") : false; }
export function isStringObject(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isStringObject") : false; }
export function isBooleanObject(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isBooleanObject") : false; }
export function isSymbolObject(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isSymbolObject") : false; }
export function isBigIntObject(v: unknown): boolean { return __tsn2_kind(v) >= 0 ? notYet("isBigIntObject") : false; }
export function isArgumentsObject(v: unknown): boolean { return false; }
export function isExternal(v: unknown): boolean { return false; }
export function isKeyObject(v: unknown): boolean { return false; }
export function isCryptoKey(v: unknown): boolean { return false; }
