// structuredClone (HTML StructuredSerialize / StructuredDeserialize as Node 24 implements it with V8's serializer) for v2:
// primitives, plain objects and class instances (own enumerable string keys, getters read; the clone is a plain object),
// arrays (holes and extra keys kept), Date, RegExp, Map, Set, the Error types (name, message, cause), DOMException, with
// shared references and cycles preserved. Functions, symbols, WeakMap / WeakSet / WeakRef / Promise / generators throw
// DataCloneError like Node. ArrayBuffers are copied; a typed array / DataView (a Buffer too: its clone is a Uint8Array)
// clones its whole buffer (once per buffer) and views it at the same offset. Not there yet (refused, never a wrong result):
// SharedArrayBuffer, resizable ArrayBuffers, proxies, the transfer option, and a function's DataCloneError message (needs
// the function's source text).
import { DOMException, Event, EventTarget } from "./event_target.ts";
import { codedTypeError } from "./errors.ts";
import { defineGlobal } from "./globals.ts";

declare function __tsn2_kind(v: unknown): number;
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_is_sab(v: unknown): boolean;

// rt object kinds (hc->kind)
const K_ARRAY = 2, K_MAP = 4, K_SET = 5, K_ERROR = 6, K_PROXY = 8, K_WEAKMAP = 10, K_WEAKSET = 11, K_DATE = 12,
  K_WEAKREF = 13, K_REGEXP = 14, K_ABUF = 20, K_BYTES = 21, K_PROMISE = 0x46, K_GEN = 0x47, K_AGEN = 0x48;

// worker_threads.markAsUncloneable: Node's clone of such an object throws a DataCloneError whose text is not reproduced
// here yet (refused instead)
export const uncloneable = new WeakSet<object>();

function notCloneable(what: string): never {
  throw new DOMException(what + " could not be cloned.", "DataCloneError");
}

function errorCtor(e: Error): ErrorConstructor {
  // V8 keeps the prototype's name when it is one of the standard error names, else Error
  const n = e.name;
  switch (n) {
    case "EvalError": return EvalError;
    case "RangeError": return RangeError;
    case "ReferenceError": return ReferenceError;
    case "SyntaxError": return SyntaxError;
    case "TypeError": return TypeError;
    case "URIError": return URIError;
    default: return Error;
  }
}

function cloneInner(v: unknown, memory: Map<object, unknown>): unknown {
  const t = typeof v;
  if (t === "symbol") notCloneable(String(v));
  if (t === "function") __tsn2_unsupported("structuredClone of a function (DataCloneError with the function's source text)");
  if (v === null || t !== "object") return v;
  const o = v as object;
  const seen = memory.get(o);
  if (seen !== undefined) return seen;
  if (uncloneable.has(o)) __tsn2_unsupported("structuredClone of an object marked with worker_threads.markAsUncloneable");
  const k = __tsn2_kind(o);
  switch (k) {
    case K_DATE: {
      const d = new Date((o as Date).getTime());
      memory.set(o, d);
      return d;
    }
    case K_REGEXP: {
      const r = new RegExp((o as RegExp).source, (o as RegExp).flags);
      memory.set(o, r);
      return r;
    }
    case K_MAP: {
      const m = new Map<unknown, unknown>();
      memory.set(o, m);
      const entries = Array.from((o as Map<unknown, unknown>).entries());
      for (const [key, val] of entries) m.set(cloneInner(key, memory), cloneInner(val, memory));
      return m;
    }
    case K_SET: {
      const s = new Set<unknown>();
      memory.set(o, s);
      const values = Array.from((o as Set<unknown>).values());
      for (const val of values) s.add(cloneInner(val, memory));
      return s;
    }
    case K_ARRAY: {
      const src = o as unknown[];
      const a: unknown[] = new Array(src.length);
      memory.set(o, a);
      for (const key of Object.keys(src)) (a as any)[key] = cloneInner((src as any)[key], memory);
      return a;
    }
    case K_WEAKMAP: notCloneable("#<WeakMap>");
    case K_WEAKSET: notCloneable("#<WeakSet>");
    case K_WEAKREF: notCloneable("#<WeakRef>");
    case K_PROMISE: notCloneable("#<Promise>");
    case K_GEN: notCloneable("#<Generator>");
    case K_AGEN: notCloneable("#<AsyncGenerator>");
    case K_PROXY: __tsn2_unsupported("structuredClone of a proxy");
    case K_ABUF: {
      if (__tsn2_is_sab(o)) __tsn2_unsupported("structuredClone of a SharedArrayBuffer");
      if ((o as any).resizable === true) __tsn2_unsupported("structuredClone of a resizable ArrayBuffer");
      const b = (o as ArrayBuffer).slice(0);
      memory.set(o, b);
      return b;
    }
    case K_BYTES: {
      const view = o as ArrayBufferView;
      const buf = cloneInner(view.buffer, memory) as ArrayBuffer;
      const tag = Object.prototype.toString.call(o).slice(8, -1);   // Buffer → Uint8Array, as V8's serializer
      const C = (globalThis as any)[tag];
      const r = tag === "DataView" ? new DataView(buf, view.byteOffset, view.byteLength) : new C(buf, view.byteOffset, (view as any).length);
      memory.set(o, r);
      return r;
    }
  }
  if (o instanceof DOMException) {
    const d = new DOMException(o.message, o.name);
    memory.set(o, d);
    return d;
  }
  if (k === K_ERROR) {
    const src = o as Error;
    const C = errorCtor(src);
    const msgDesc = Object.getOwnPropertyDescriptor(src, "message");
    const e = msgDesc !== undefined && "value" in msgDesc ? new C(String(msgDesc.value)) : new C();
    memory.set(o, e);
    const causeDesc = Object.getOwnPropertyDescriptor(src, "cause");
    if (causeDesc !== undefined && "value" in causeDesc) {
      Object.defineProperty(e, "cause", { value: cloneInner(causeDesc.value, memory), writable: true, enumerable: false, configurable: true });
    }
    return e;
  }
  if (o instanceof EventTarget || o instanceof Event) __tsn2_unsupported("structuredClone of a platform object (Event / EventTarget / AbortSignal)");
  // plain objects and class instances: own enumerable string keys, in order; the clone is a plain object
  const r: { [key: string]: unknown } = {};
  memory.set(o, r);
  for (const key of Object.keys(o)) r[key] = cloneInner((o as any)[key], memory);
  return r;
}

export function structuredClone(...args: [value: unknown, options?: { transfer?: unknown[] }]): any {
  if (args.length === 0) throw codedTypeError("ERR_MISSING_ARGS", 'The "value" argument must be specified');
  const options = args[1];
  if (options !== undefined && options !== null && typeof options === "object" && options.transfer !== undefined) {
    const tr = options.transfer as unknown[];
    if (tr.length > 0) __tsn2_unsupported("structuredClone with a transfer list");
  }
  return cloneInner(args[0], new Map());
}
defineGlobal("structuredClone", structuredClone, true);
