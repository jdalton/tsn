// WHATWG Streams (node:stream/web, Node 24's lib/internal/webstreams/*): ReadableStream (default and byte sources, default
// readers, async iteration, tee, pipeTo / pipeThrough, from), WritableStream, TransformStream, the queuing strategies and
// TextEncoderStream / TextDecoderStream. The algorithms follow the spec text step by step; error messages are Node's
// (ERR_INVALID_STATE / ERR_INVALID_ARG_VALUE / ERR_INVALID_ARG_TYPE).
// Instance state lives in WeakMaps (as in internal/event_target.ts) so the objects carry no own properties.
// Differences from Node (documented in docs/REPORT-v2lib.md):
// - Byte sources: chunks are copied, not transferred (v2's ArrayBuffers cannot be detached); BYOB readers and
//   autoAllocateChunkSize are not supported yet (byobRequest is always null).
// - console.log of a stream prints the class name with no fields (v2's inspect has no custom-inspect hook).
import { Uint8Array, TextEncoder, TextDecoder } from "./bytes.ts";
import { codedTypeError, codedRangeError, invalidArgType } from "./errors.ts";
import { AbortController, AbortSignal } from "./event_target.ts";
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_is_ab(v: unknown): boolean;
declare function __tsn2_is_view(v: unknown): boolean;

// ---- helpers ----
// a write request: the promise of writer.write(), or the shared tracker of node:stream's web adapters (writerWriteWithRequest)
interface WriteRequest { resolve: (v: undefined) => void; reject: (e: unknown) => void }
interface Deferred<T> { promise: Promise<T>; resolve: (v: T) => void; reject: (e: unknown) => void; settled: boolean }
function defer<T>(): Deferred<T> {
  const d: Deferred<T> = { promise: undefined as unknown as Promise<T>, resolve: undefined as unknown as (v: T) => void, reject: undefined as unknown as (e: unknown) => void, settled: false };
  d.promise = new Promise<T>((res, rej) => {
    d.resolve = (v: T) => { if (!d.settled) { d.settled = true; res(v); } };
    d.reject = (e: unknown) => { if (!d.settled) { d.settled = true; rej(e); } };
  });
  return d;
}
function resolvedDeferred<T>(v: T): Deferred<T> {
  const d = defer<T>();
  d.resolve(v);
  return d;
}
function rejectedDeferred<T>(e: unknown): Deferred<T> {
  const d = defer<T>();
  d.reject(e);
  handled(d.promise);
  return d;
}
function noop(): void {}
function handled(p: Promise<unknown>): void {
  p.then(undefined, noop);
}
function invalidState(msg: string): TypeError {
  return codedTypeError("ERR_INVALID_STATE", "Invalid state: " + msg);
}
function inspectValue(v: unknown): string {
  if (typeof v === "string") return v.indexOf("'") === -1 ? `'${v}'` : JSON.stringify(v);
  return String(v);
}
function argValueRange(name: string, value: unknown): RangeError {
  const kind = name.indexOf(".") === -1 ? "argument" : "property";
  return codedRangeError("ERR_INVALID_ARG_VALUE", `The ${kind} '${name}' is invalid. Received ${inspectValue(value)}`);
}
// a promise for f's result; a throw becomes a rejection
function promiseCall(f: Function, self: unknown, args: unknown[]): Promise<unknown> {
  try {
    return Promise.resolve(f.apply(self, args));
  } catch (e) {
    return Promise.reject(e);
  }
}
function getMethod(o: any, name: string, where: string): Function | undefined {
  const f = o[name];
  if (f === undefined) return undefined;
  if (typeof f !== "function") throw invalidArgType(`${where}.${name}`, "function", f);
  return f;
}
function extractHighWaterMark(strategy: any, dflt: number): number {
  const v0 = strategy === undefined || strategy === null ? undefined : strategy.highWaterMark;
  if (v0 === undefined) return dflt;
  const v = +v0;
  if (v !== v || v < 0) throw argValueRange("strategy.highWaterMark", v);
  return v;
}
function extractSize(strategy: any): (chunk: unknown) => number {
  const s = strategy === undefined || strategy === null ? undefined : strategy.size;
  if (s === undefined) return () => 1;
  if (typeof s !== "function") throw invalidArgType("strategy.size", "function", s);
  return (chunk: unknown) => s(chunk);
}
function checkObjectArg(v: unknown, name: string): void {
  if (v !== undefined && v !== null && typeof v !== "object" && typeof v !== "function") throw invalidArgType(name, "object", v);
}

// a queue with sizes (spec "queue-with-sizes")
interface SizedQueue { queue: unknown[]; sizes: number[]; head: number; total: number }
function enqueueValueWithSize(q: SizedQueue, v: unknown, size: number): void {
  if (typeof size !== "number" || size !== size || size < 0 || size === Infinity) {
    throw codedRangeError("ERR_INVALID_ARG_VALUE", `The argument 'size' is invalid. Received ${inspectValue(size)}`);
  }
  q.queue.push(v);
  q.sizes.push(size);
  q.total += size;
}
function dequeueValue(q: SizedQueue): unknown {
  const v = q.queue[q.head];
  const s = q.sizes[q.head];
  q.queue[q.head] = undefined;
  q.head++;
  q.total -= s;
  if (q.total < 0) q.total = 0;
  if (q.head > 64 && q.head * 2 > q.queue.length) {
    q.queue = q.queue.slice(q.head);
    q.sizes = q.sizes.slice(q.head);
    q.head = 0;
  }
  return v;
}
function peekQueueValue(q: SizedQueue): unknown {
  return q.queue[q.head];
}
function queueLength(q: SizedQueue): number {
  return q.queue.length - q.head;
}
function resetQueue(q: SizedQueue): void {
  q.queue = [];
  q.sizes = [];
  q.head = 0;
  q.total = 0;
}

// =====================================================================================================================
// ReadableStream
// =====================================================================================================================

// queued: the chunk came from the queue at read() time (Node answers that read with `{ done, value }`, a pending one with
// `{ value, done }`)
interface ReadRequest { chunk: (v: unknown, queued?: boolean) => void; close: () => void; error: (e: unknown) => void }
interface RSState {
  state: string;            // "readable" | "closed" | "errored"
  reader: ReaderState | undefined;
  storedError: unknown;
  disturbed: boolean;
  controller: RSCState;
  ended?: Deferred<undefined>;   // stream.finished() waits for the end (made when asked for)
}
interface ReaderState { stream: RSState | undefined; owner: ReadableStream | undefined; readRequests: ReadRequest[]; closed: Deferred<undefined> }
interface RSCState extends SizedQueue {
  stream: RSState;
  bytes: boolean;
  started: boolean;
  closeRequested: boolean;
  pullAgain: boolean;
  pulling: boolean;
  hwm: number;
  size: ((c: unknown) => number) | undefined;
  pullAlgorithm: (() => Promise<unknown>) | undefined;
  cancelAlgorithm: ((r: unknown) => Promise<unknown>) | undefined;
}

const rsStates = new WeakMap<object, RSState>();
const readerStates = new WeakMap<object, ReaderState>();
const rscStates = new WeakMap<object, RSCState>();
let constructingController = false;

function rs(s: unknown): RSState {
  const st = typeof s === "object" && s !== null ? rsStates.get(s) : undefined;
  if (st === undefined) throw invalidArgType("this", "ReadableStream", s);
  return st;
}
export function isReadableStream(s: unknown): boolean {
  return typeof s === "object" && s !== null && rsStates.has(s);
}

function rsLocked(s: RSState): boolean {
  return s.reader !== undefined;
}

function rscCanCloseOrEnqueue(c: RSCState): boolean {
  return !c.closeRequested && c.stream.state === "readable";
}
function rscDesiredSize(c: RSCState): number | null {
  const st = c.stream.state;
  if (st === "errored") return null;
  if (st === "closed") return 0;
  return c.hwm - c.total;
}
function rscShouldCallPull(c: RSCState): boolean {
  if (!rscCanCloseOrEnqueue(c) || !c.started) return false;
  const r = c.stream.reader;
  if (r !== undefined && r.readRequests.length > 0) return true;
  const d = rscDesiredSize(c);
  return d !== null && d > 0;
}
function rscClearAlgorithms(c: RSCState): void {
  c.pullAlgorithm = undefined;
  c.cancelAlgorithm = undefined;
  c.size = undefined;
}
function rscCallPullIfNeeded(c: RSCState): void {
  if (!rscShouldCallPull(c)) return;
  if (c.pulling) {
    c.pullAgain = true;
    return;
  }
  c.pulling = true;
  const pull = c.pullAlgorithm;
  const p = pull === undefined ? Promise.resolve(undefined) : pull();
  p.then(() => {
    c.pulling = false;
    if (c.pullAgain) {
      c.pullAgain = false;
      rscCallPullIfNeeded(c);
    }
  }, (e: unknown) => rscError(c, e));
}
function rscError(c: RSCState, e: unknown): void {
  if (c.stream.state !== "readable") return;
  resetQueue(c);
  rscClearAlgorithms(c);
  rsError(c.stream, e);
}
function rscClose(c: RSCState): void {
  if (!rscCanCloseOrEnqueue(c)) return;
  c.closeRequested = true;
  if (queueLength(c) === 0) {
    rscClearAlgorithms(c);
    rsClose(c.stream);
  }
}
// byte sources: the chunk read is a new Uint8Array over a copy of the view's bytes
function byteChunk(chunk: unknown): Uint8Array {
  if (!__tsn2_is_view(chunk)) throw invalidArgType("chunk", "ArrayBufferView", chunk);
  const v = chunk as Uint8Array;
  if (v.byteLength === 0) throw codedTypeError("ERR_INVALID_STATE", "Invalid state: chunk ArrayBuffer is zero-length or detached");
  return new Uint8Array(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
}
function rscEnqueue(c: RSCState, chunk: unknown): void {
  if (!rscCanCloseOrEnqueue(c)) return;
  const s = c.stream;
  const r = s.reader;
  if (r !== undefined && r.readRequests.length > 0) {
    const req = r.readRequests.shift() as ReadRequest;
    req.chunk(chunk);
  } else {
    let size = 1;
    if (c.bytes) size = (chunk as Uint8Array).byteLength;
    else if (c.size !== undefined) {
      try {
        size = c.size(chunk);
      } catch (e) {
        rscError(c, e);
        throw e;
      }
    }
    try {
      enqueueValueWithSize(c, chunk, size);
    } catch (e) {
      rscError(c, e);
      throw e;
    }
  }
  rscCallPullIfNeeded(c);
}
function rscPullSteps(c: RSCState, req: ReadRequest): void {
  const s = c.stream;
  if (queueLength(c) > 0) {
    const chunk = dequeueValue(c);
    if (c.closeRequested && queueLength(c) === 0) {
      rscClearAlgorithms(c);
      rsClose(s);
    } else rscCallPullIfNeeded(c);
    req.chunk(chunk, true);
  } else {
    (s.reader as ReaderState).readRequests.push(req);
    rscCallPullIfNeeded(c);
  }
}

export class ReadableStreamDefaultController {
  constructor() {
    if (!constructingController) throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  get desiredSize(): number | null {
    return rscDesiredSize(rscOf(this));
  }
  close(): void {
    const c = rscOf(this);
    if (!rscCanCloseOrEnqueue(c)) throw invalidState("Controller is already closed");
    rscClose(c);
  }
  enqueue(chunk?: unknown): void {
    const c = rscOf(this);
    if (!rscCanCloseOrEnqueue(c)) throw invalidState("Controller is already closed");
    rscEnqueue(c, chunk);
  }
  error(e?: unknown): void {
    rscError(rscOf(this), e);
  }
}
Object.defineProperty(ReadableStreamDefaultController.prototype, Symbol.toStringTag, { value: "ReadableStreamDefaultController", configurable: true });

export class ReadableByteStreamController {
  constructor() {
    if (!constructingController) throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  get byobRequest(): null {
    rscOf(this);
    return null;
  }
  get desiredSize(): number | null {
    return rscDesiredSize(rscOf(this));
  }
  close(): void {
    const c = rscOf(this);
    if (c.closeRequested) throw invalidState("Controller is already closed");
    if (c.stream.state !== "readable") throw invalidState("ReadableStream is already closed");
    rscClose(c);
  }
  enqueue(chunk?: unknown): void {
    const c = rscOf(this);
    const v = byteChunk(chunk);
    if (c.closeRequested) throw invalidState("Controller is already closed");
    if (c.stream.state !== "readable") throw invalidState("ReadableStream is already closed");
    rscEnqueue(c, v);
  }
  error(e?: unknown): void {
    rscError(rscOf(this), e);
  }
}
Object.defineProperty(ReadableByteStreamController.prototype, Symbol.toStringTag, { value: "ReadableByteStreamController", configurable: true });

export class ReadableStreamBYOBRequest {
  constructor() {
    throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
}

function rscOf(c: unknown): RSCState {
  const st = typeof c === "object" && c !== null ? rscStates.get(c) : undefined;
  if (st === undefined) throw invalidArgType("this", "ReadableStreamDefaultController", c);
  return st;
}

function newController(bytes: boolean): object {
  constructingController = true;
  try {
    return bytes ? new ReadableByteStreamController() : new ReadableStreamDefaultController();
  } finally {
    constructingController = false;
  }
}

// SetUpReadableStream(Default|Byte)Controller
function setUpController(s: RSState, bytes: boolean, start: (c: object) => unknown, pull: ((c: object) => Promise<unknown>) | undefined,
                         cancel: ((r: unknown) => Promise<unknown>) | undefined, hwm: number, size: ((c: unknown) => number) | undefined): void {
  const obj = newController(bytes);
  const c: RSCState = {
    queue: [], sizes: [], head: 0, total: 0, stream: s, bytes, started: false, closeRequested: false, pullAgain: false,
    pulling: false, hwm, size, pullAlgorithm: undefined, cancelAlgorithm: undefined,
  };
  c.pullAlgorithm = pull === undefined ? undefined : () => pull(obj);
  c.cancelAlgorithm = cancel;
  rscStates.set(obj, c);
  ctrlObjects.set(c, obj);
  s.controller = c;
  const r = start(obj);
  Promise.resolve(r).then(() => {
    c.started = true;
    rscCallPullIfNeeded(c);
  }, (e: unknown) => rscError(c, e));
}
const ctrlObjects = new WeakMap<RSCState, object>();

function rsClose(s: RSState): void {
  s.state = "closed";
  if (s.ended !== undefined) s.ended.resolve(undefined);
  const r = s.reader;
  if (r === undefined) return;
  r.closed.resolve(undefined);
  const reqs = r.readRequests;
  r.readRequests = [];
  for (const q of reqs) q.close();
}
function rsError(s: RSState, e: unknown): void {
  s.state = "errored";
  s.storedError = e;
  if (s.ended !== undefined) s.ended.reject(e);
  const r = s.reader;
  if (r === undefined) return;
  r.closed.reject(e);
  handled(r.closed.promise);
  const reqs = r.readRequests;
  r.readRequests = [];
  for (const q of reqs) q.error(e);
}
export function rsCancel(s: RSState, reason: unknown): Promise<undefined> {
  s.disturbed = true;
  if (s.state === "closed") return Promise.resolve(undefined);
  if (s.state === "errored") return Promise.reject(s.storedError);
  rsClose(s);
  const c = s.controller;
  resetQueue(c);
  const cancel = c.cancelAlgorithm;
  rscClearAlgorithms(c);
  const p = cancel === undefined ? Promise.resolve(undefined) : cancel(reason);
  return p.then(() => undefined);
}

function newReaderState(s: RSState): ReaderState {
  if (rsLocked(s)) throw invalidState("ReadableStream is locked");
  const r: ReaderState = { stream: s, owner: undefined, readRequests: [], closed: defer<undefined>() };
  s.reader = r;
  if (s.state === "closed") r.closed.resolve(undefined);
  else if (s.state === "errored") {
    r.closed.reject(s.storedError);
    handled(r.closed.promise);
  }
  return r;
}
function readerRead(r: ReaderState, req: ReadRequest): void {
  const s = r.stream as RSState;
  s.disturbed = true;
  if (s.state === "closed") req.close();
  else if (s.state === "errored") req.error(s.storedError);
  else rscPullSteps(s.controller, req);
}
let releasedError: TypeError | undefined;
let releasingError: TypeError | undefined;
function readerRelease(r: ReaderState): void {
  const s = r.stream as RSState;
  if (releasedError === undefined) releasedError = invalidState("Reader released");
  if (s.state === "readable") r.closed.reject(releasedError);
  else r.closed = rejectedDeferred<undefined>(releasedError);
  handled(r.closed.promise);
  s.reader = undefined;
  r.stream = undefined;
  if (releasingError === undefined) releasingError = invalidState("Releasing reader");
  const reqs = r.readRequests;
  r.readRequests = [];
  for (const q of reqs) q.error(releasingError);
}
function readPromise(r: ReaderState): Promise<{ value: unknown; done: boolean }> {
  if (r.stream === undefined) return Promise.reject(invalidState("The reader is not attached to a stream"));
  const d = defer<{ value: unknown; done: boolean }>();
  readerRead(r, {
    chunk: (v: unknown, queued?: boolean) => d.resolve(queued ? { done: false, value: v } : { value: v, done: false }),
    close: () => d.resolve({ value: undefined, done: true }),
    error: (e: unknown) => d.reject(e),
  });
  return d.promise;
}

export class ReadableStreamDefaultReader {
  constructor(stream?: unknown) {
    if (!isReadableStream(stream)) throw invalidArgType("stream", "ReadableStream", stream);
    const r = newReaderState(rs(stream));
    r.owner = stream as ReadableStream;
    readerStates.set(this, r);
  }
  read(): Promise<{ value: any; done: boolean }> {
    return readPromise(rdr(this));
  }
  releaseLock(): void {
    const r = rdr(this);
    if (r.stream === undefined) return;
    readerRelease(r);
  }
  get closed(): Promise<undefined> {
    return rdr(this).closed.promise;
  }
  cancel(reason?: unknown): Promise<undefined> {
    const r = rdr(this);
    if (r.stream === undefined) return Promise.reject(invalidState("The reader is not attached to a stream"));
    return rsCancel(r.stream, reason);
  }
}
Object.defineProperty(ReadableStreamDefaultReader.prototype, Symbol.toStringTag, { value: "ReadableStreamDefaultReader", configurable: true });
function rdr(r: unknown): ReaderState {
  const st = typeof r === "object" && r !== null ? readerStates.get(r) : undefined;
  if (st === undefined) throw invalidArgType("this", "ReadableStreamDefaultReader", r);
  return st;
}

export class ReadableStreamBYOBReader {
  constructor(_stream?: unknown) {
    __tsn2_unsupported("ReadableStreamBYOBReader (web streams)");
  }
}

// the async iterator of a ReadableStream (values() / for await)
const asyncIteratorProto = Object.getPrototypeOf(Object.getPrototypeOf((async function* () {})()));
function makeAsyncIterator(s: RSState, preventCancel: boolean): object {
  const r = newReaderState(s);
  let ongoing: Promise<unknown> | undefined;
  let finished = false;
  const nextSteps = (): Promise<{ value: unknown; done: boolean }> => {
    if (finished) return Promise.resolve({ done: true, value: undefined });
    const d = defer<{ value: unknown; done: boolean }>();
    readerRead(r, {
      chunk: (v: unknown) => d.resolve({ value: v, done: false }),
      close: () => {
        finished = true;
        if (r.stream !== undefined) readerRelease(r);
        d.resolve({ done: true, value: undefined });
      },
      error: (e: unknown) => {
        finished = true;
        if (r.stream !== undefined) readerRelease(r);
        d.reject(e);
      },
    });
    return d.promise;
  };
  const returnSteps = (value: unknown): Promise<{ value: unknown; done: boolean }> => {
    if (finished) return Promise.resolve({ done: true, value });
    finished = true;
    if (r.stream === undefined) return Promise.resolve({ done: true, value });
    if (!preventCancel) {
      const st = r.stream;
      const p = rsCancel(st, value);
      readerRelease(r);
      return p.then(() => ({ done: true, value }));
    }
    readerRelease(r);
    return Promise.resolve({ done: true, value });
  };
  const it = Object.create(asyncIteratorProto);
  Object.defineProperty(it, "next", {
    value: function next(): Promise<unknown> {
      const p: Promise<unknown> = ongoing === undefined ? nextSteps() : ongoing.then(nextSteps, nextSteps);
      ongoing = p;
      return p;
    }, writable: true, enumerable: false, configurable: true,
  });
  Object.defineProperty(it, "return", {
    value: function ret(value?: unknown): Promise<unknown> {
      const p: Promise<unknown> = ongoing === undefined ? returnSteps(value) : ongoing.then(() => returnSteps(value), () => returnSteps(value));
      ongoing = p;
      return p;
    }, writable: true, enumerable: false, configurable: true,
  });
  return it;
}

let creatingStream = false;
export class ReadableStream<R = any> {
  constructor(source?: unknown, strategy?: unknown) {
    const s: RSState = { state: "readable", reader: undefined, storedError: undefined, disturbed: false, controller: undefined as unknown as RSCState };
    rsStates.set(this, s);
    if (creatingStream) return;
    checkObjectArg(source, "source");
    checkObjectArg(strategy, "strategy");
    const src: any = source === undefined || source === null ? {} : source;
    const type = src.type;
    const start = getMethod(src, "start", "source");
    const pull = getMethod(src, "pull", "source");
    const cancel = getMethod(src, "cancel", "source");
    const startAlg = (c: object): unknown => (start === undefined ? undefined : start.call(src, c));
    const pullAlg = pull === undefined ? undefined : (c: object): Promise<unknown> => promiseCall(pull, src, [c]);
    const cancelAlg = cancel === undefined ? undefined : (r: unknown): Promise<unknown> => promiseCall(cancel, src, [r]);
    if (type !== undefined && String(type) === "bytes") {
      if (strategy !== undefined && strategy !== null && (strategy as any).size !== undefined) throw argValueRange("strategy.size", (strategy as any).size);
      if (src.autoAllocateChunkSize !== undefined) __tsn2_unsupported("ReadableStream autoAllocateChunkSize (web streams)");
      const hwm = extractHighWaterMark(strategy, 0);
      setUpController(s, true, startAlg, pullAlg, cancelAlg, hwm, undefined);
    } else if (type === undefined) {
      const size = extractSize(strategy);
      const hwm = extractHighWaterMark(strategy, 1);
      setUpController(s, false, startAlg, pullAlg, cancelAlg, hwm, size);
    } else {
      throw argValueRange("source.type", type);
    }
  }
  get locked(): boolean {
    return rsLocked(rs(this));
  }
  cancel(reason?: unknown): Promise<undefined> {
    let s: RSState;
    try {
      s = rs(this);
    } catch (e) {
      return Promise.reject(e);
    }
    if (rsLocked(s)) return Promise.reject(invalidState("ReadableStream is locked"));
    return rsCancel(s, reason);
  }
  getReader(options?: unknown): ReadableStreamDefaultReader {
    rs(this);
    checkObjectArg(options, "options");
    const mode = options === undefined || options === null ? undefined : (options as any).mode;
    if (mode !== undefined) {
      if (String(mode) === "byob") __tsn2_unsupported("ReadableStreamBYOBReader (web streams)");
      throw argValueRange("options.mode", mode);
    }
    return new ReadableStreamDefaultReader(this);
  }
  pipeThrough(transform: any, options?: unknown): ReadableStream {
    const s = rs(this);
    if (transform === null || typeof transform !== "object") throw invalidArgType("transform", "object", transform);
    const readable = transform.readable;
    const writable = transform.writable;
    if (!isReadableStream(readable)) throw invalidArgType("transform.readable", "ReadableStream", readable);
    if (!isWritableStream(writable)) throw invalidArgType("transform.writable", "WritableStream", writable);
    const o = pipeOptions(options);
    if (rsLocked(s)) throw invalidState("The ReadableStream is locked");
    if (wsLocked(ws(writable))) throw invalidState("The WritableStream is locked");
    const p = pipeTo(s, ws(writable), o.preventClose, o.preventAbort, o.preventCancel, o.signal);
    handled(p);
    return readable;
  }
  pipeTo(destination: unknown, options?: unknown): Promise<undefined> {
    try {
      const s = rs(this);
      if (!isWritableStream(destination)) throw invalidArgType("transform.writable", "WritableStream", destination);
      const o = pipeOptions(options);
      if (rsLocked(s)) throw invalidState("ReadableStream is locked");
      if (wsLocked(ws(destination))) throw invalidState("WritableStream is locked");
      return pipeTo(s, ws(destination), o.preventClose, o.preventAbort, o.preventCancel, o.signal);
    } catch (e) {
      return Promise.reject(e);
    }
  }
  tee(): ReadableStream[] {
    return tee(rs(this));
  }
  values(options?: unknown): AsyncIterableIterator<R> {
    const s = rs(this);
    checkObjectArg(options, "options");
    const pc = options !== undefined && options !== null && Boolean((options as any).preventCancel);
    return makeAsyncIterator(s, pc) as AsyncIterableIterator<R>;
  }
  [Symbol.asyncIterator](options?: unknown): AsyncIterableIterator<R> {
    return this.values(options);
  }
  static from(iterable: unknown): ReadableStream {
    return readableFrom(iterable);
  }
}
Object.defineProperty(ReadableStream.prototype, Symbol.toStringTag, { value: "ReadableStream", configurable: true });
// what stream.isReadable / isErrored / isDisturbed ask
function stateGetter(key: string, f: (s: RSState) => boolean): void {
  Object.defineProperty(ReadableStream.prototype, Symbol.for("nodejs.stream." + key), { get() { return f(rsStates.get(this) as RSState); }, configurable: true });
}
stateGetter("disturbed", (s) => s.disturbed);
stateGetter("errored", (s) => s.state === "errored");
stateGetter("readable", (s) => s.state === "readable");
// { promise }: settled when the stream closes or errors (stream.finished)
function endedGetter(proto: object, state: (o: object) => RSState | WSState): void {
  Object.defineProperty(proto, Symbol.for("nodejs.webstream.isClosedPromise"), {
    get() {
      const s = state(this);
      if (s.ended === undefined) {
        s.ended = defer<undefined>();
        handled(s.ended.promise);
        if (s.state === "closed") s.ended.resolve(undefined);
        else if (s.state === "errored") s.ended.reject(s.storedError);
      }
      return s.ended;
    },
    configurable: true,
  });
}
endedGetter(ReadableStream.prototype, (o) => rsStates.get(o) as RSState);

function bareStream(): { obj: ReadableStream; st: RSState } {
  creatingStream = true;
  let obj: ReadableStream;
  try {
    obj = new ReadableStream();
  } finally {
    creatingStream = false;
  }
  return { obj, st: rs(obj) };
}
// CreateReadableStream: a stream over algorithms (used by fetch bodies, tee, TransformStream, from)
export function createReadableStream(start: (c: object) => unknown, pull: ((c: object) => Promise<unknown>) | undefined,
                                     cancel: ((r: unknown) => Promise<unknown>) | undefined, hwm: number = 1,
                                     size: ((c: unknown) => number) | undefined = undefined, bytes: boolean = false): ReadableStream {
  const { obj, st } = bareStream();
  setUpController(st, bytes, start, pull, cancel, hwm, bytes ? undefined : size === undefined ? () => 1 : size);
  return obj;
}
// internal access for fetch's body handling
export function streamIsDisturbed(s: ReadableStream): boolean {
  return rs(s).disturbed;
}
export function streamIsLocked(s: ReadableStream): boolean {
  return rsLocked(rs(s));
}
export function streamIsErrored(s: ReadableStream): boolean {
  return rs(s).state === "errored";
}
export function streamCancel(s: ReadableStream, reason: unknown): Promise<undefined> {
  return rsCancel(rs(s), reason);
}
// controller operations by controller object (fetch feeds a stream it made with createReadableStream)
export function controllerEnqueue(c: object, chunk: unknown): void {
  rscEnqueue(rscOf(c), chunk);
}
export function controllerClose(c: object): void {
  rscClose(rscOf(c));
}
export function controllerError(c: object, e: unknown): void {
  rscError(rscOf(c), e);
}
export function controllerDesiredSize(c: object): number | null {
  return rscDesiredSize(rscOf(c));
}
// read every chunk (fetch's "fully read body"): a reader is taken (the stream becomes locked and disturbed)
export function readAllChunks(s: ReadableStream): Promise<unknown[]> {
  const r = newReaderState(rs(s));
  const out: unknown[] = [];
  const d = defer<unknown[]>();
  const step = (): void => {
    readerRead(r, {
      chunk: (v: unknown) => {
        out.push(v);
        queueMicrotask(step);
      },
      close: () => d.resolve(out),
      error: (e: unknown) => d.reject(e),
    });
  };
  step();
  return d.promise;
}

function readableFrom(iterable: unknown): ReadableStream {
  let it: any;
  const o: any = iterable;
  const ai = o === null || o === undefined ? undefined : o[Symbol.asyncIterator];
  if (typeof ai === "function") it = ai.call(o);
  else {
    const si = o === null || o === undefined ? undefined : o[Symbol.iterator];
    if (typeof si !== "function") throw codedTypeError("ERR_ARG_NOT_ITERABLE", "Iterable must be iterable");
    const sync = si.call(o);
    it = {
      next: () => {
        const r = sync.next();
        return Promise.resolve(r.value).then((v: unknown) => ({ value: v, done: r.done }));
      },
      return: (v: unknown) => {
        const f = sync.return;
        return Promise.resolve(typeof f === "function" ? f.call(sync, v) : { value: v, done: true });
      },
    };
  }
  if (it === null || typeof it !== "object") throw codedTypeError("ERR_INVALID_STATE", "Invalid state: The iterator method must return an object");
  const next = it.next;
  return createReadableStream(noop, (c: object) => {
    let r: Promise<unknown>;
    try {
      r = Promise.resolve(next.call(it));
    } catch (e) {
      return Promise.reject(e);
    }
    return r.then((res: any) => {
      if (res === null || typeof res !== "object") throw codedTypeError("ERR_INVALID_STATE", "Invalid state: The promise returned by the iterator.next() method must fulfill with an object");
      if (res.done) controllerClose(c);
      else controllerEnqueue(c, res.value);
    });
  }, (reason: unknown) => {
    let ret: any;
    try {
      ret = it.return;
    } catch (e) {
      return Promise.reject(e);
    }
    if (ret === undefined || ret === null) return Promise.resolve(undefined);
    let r: Promise<unknown>;
    try {
      r = Promise.resolve(ret.call(it, reason));
    } catch (e) {
      return Promise.reject(e);
    }
    return r.then((res: any) => {
      if (res === null || typeof res !== "object") throw codedTypeError("ERR_INVALID_STATE", "Invalid state: The promise returned by the iterator.return() method must fulfill with an object");
    });
  }, 0);
}

// ReadableStreamDefaultTee (byte streams: the second branch gets a copy of each chunk)
function tee(s: RSState): ReadableStream[] {
  const r = newReaderState(s);
  const bytes = s.controller.bytes;
  let reading = false, readAgain = false, canceled1 = false, canceled2 = false;
  let reason1: unknown, reason2: unknown;
  let c1: object | undefined, c2: object | undefined;
  const cancelPromise = defer<undefined>();
  const pull = (): Promise<unknown> => {
    if (reading) {
      readAgain = true;
      return Promise.resolve(undefined);
    }
    reading = true;
    readerRead(r, {
      chunk: (v: unknown) => {
        queueMicrotask(() => {
          readAgain = false;
          const v2 = bytes && !canceled1 && !canceled2 ? new Uint8Array(v as Uint8Array) : v;
          if (!canceled1) rscEnqueue(rscOf(c1 as object), v);
          if (!canceled2) rscEnqueue(rscOf(c2 as object), v2);
          reading = false;
          if (readAgain) pull();
        });
      },
      close: () => {
        reading = false;
        if (!canceled1) rscClose(rscOf(c1 as object));
        if (!canceled2) rscClose(rscOf(c2 as object));
        if (!canceled1 || !canceled2) cancelPromise.resolve(undefined);
      },
      error: () => { reading = false; },
    });
    return Promise.resolve(undefined);
  };
  const cancel1 = (reason: unknown): Promise<unknown> => {
    canceled1 = true;
    reason1 = reason;
    if (canceled2) cancelPromise.resolve(rsCancel(s, [reason1, reason2]) as unknown as undefined);
    return cancelPromise.promise;
  };
  const cancel2 = (reason: unknown): Promise<unknown> => {
    canceled2 = true;
    reason2 = reason;
    if (canceled1) cancelPromise.resolve(rsCancel(s, [reason1, reason2]) as unknown as undefined);
    return cancelPromise.promise;
  };
  const b1 = createReadableStream((c: object) => { c1 = c; }, pull, cancel1, bytes ? 0 : 1, undefined, bytes);
  const b2 = createReadableStream((c: object) => { c2 = c; }, pull, cancel2, bytes ? 0 : 1, undefined, bytes);
  r.closed.promise.then(undefined, (e: unknown) => {
    rscError(rscOf(c1 as object), e);
    rscError(rscOf(c2 as object), e);
    if (!canceled1 || !canceled2) cancelPromise.resolve(undefined);
  });
  return [b1, b2];
}

interface PipeOpts { preventClose: boolean; preventAbort: boolean; preventCancel: boolean; signal: AbortSignal | undefined }
function pipeOptions(options: unknown): PipeOpts {
  checkObjectArg(options, "options");
  const o: any = options === undefined || options === null ? {} : options;
  const signal = o.signal;
  if (signal !== undefined && !(signal instanceof AbortSignal)) throw invalidArgType("options.signal", "AbortSignal", signal);
  return { preventClose: Boolean(o.preventClose), preventAbort: Boolean(o.preventAbort), preventCancel: Boolean(o.preventCancel), signal };
}

// ReadableStreamPipeTo
function pipeTo(source: RSState, dest: WSState, preventClose: boolean, preventAbort: boolean, preventCancel: boolean, signal: AbortSignal | undefined): Promise<undefined> {
  const reader = newReaderState(source);
  const writer = newWriterState(dest);
  source.disturbed = true;
  let shuttingDown = false;
  let currentWrite: Promise<unknown> = Promise.resolve(undefined);
  const result = defer<undefined>();
  let abortListener: (() => void) | undefined;

  const waitForWritesToFinish = (): Promise<unknown> => {
    const old = currentWrite;
    return old.then(() => (old !== currentWrite ? waitForWritesToFinish() : undefined));
  };
  const finalize = (isError: boolean, error: unknown): void => {
    writerRelease(writer);
    if (reader.stream !== undefined) readerRelease(reader);
    if (signal !== undefined && abortListener !== undefined) signal.removeEventListener("abort", abortListener);
    if (isError) result.reject(error);
    else result.resolve(undefined);
  };
  const shutdownWithAction = (action: () => Promise<unknown>, isError: boolean, error: unknown): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    const doTheRest = (): void => {
      let p: Promise<unknown>;
      try {
        p = action();
      } catch (e) {
        p = Promise.reject(e);
      }
      p.then(() => finalize(isError, error), (e: unknown) => finalize(true, e));
    };
    if (dest.state === "writable" && !wsCloseQueuedOrInFlight(dest)) waitForWritesToFinish().then(doTheRest);
    else doTheRest();
  };
  const shutdown = (isError: boolean, error: unknown): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (dest.state === "writable" && !wsCloseQueuedOrInFlight(dest)) waitForWritesToFinish().then(() => finalize(isError, error));
    else finalize(isError, error);
  };

  if (signal !== undefined) {
    const abortAlgorithm = (): void => {
      const error = signal.reason;
      const actions: (() => Promise<unknown>)[] = [];
      if (!preventAbort) actions.push(() => (dest.state === "writable" ? wsAbort(dest, error) : Promise.resolve(undefined)));
      if (!preventCancel) actions.push(() => (source.state === "readable" ? rsCancel(source, error) : Promise.resolve(undefined)));
      shutdownWithAction(() => Promise.all(actions.map((a) => a())), true, error);
    };
    if (signal.aborted) {
      abortAlgorithm();
      return result.promise;
    }
    abortListener = abortAlgorithm;
    signal.addEventListener("abort", abortAlgorithm, { once: true });
  }

  // errors and closing, propagated forward and backward
  const onSourceError = (e: unknown): void => {
    if (!preventAbort) shutdownWithAction(() => wsAbort(dest, e), true, e);
    else shutdown(true, e);
  };
  const onDestError = (e: unknown): void => {
    if (!preventCancel) shutdownWithAction(() => rsCancel(source, e), true, e);
    else shutdown(true, e);
  };
  const onSourceClosed = (): void => {
    if (!preventClose) shutdownWithAction(() => writerCloseWithErrorPropagation(writer), false, undefined);
    else shutdown(false, undefined);
  };
  if (source.state === "errored") onSourceError(source.storedError);
  else reader.closed.promise.then(() => { if (!shuttingDown) onSourceClosed(); }, (e: unknown) => onSourceError(e));
  if (dest.state === "errored") onDestError(dest.storedError);
  else writer.closed.promise.then(undefined, (e: unknown) => onDestError(e));
  if (source.state === "closed") onSourceClosed();
  if (wsCloseQueuedOrInFlight(dest) || dest.state === "closed") {
    const destClosed = new TypeError("the destination writable stream closed before all data could be piped to it");
    if (!preventCancel) shutdownWithAction(() => rsCancel(source, destClosed), true, destClosed);
    else shutdown(true, destClosed);
  }

  const pipeStep = (): Promise<boolean> => {
    if (shuttingDown) return Promise.resolve(true);
    return writer.ready.promise.then(() => new Promise<boolean>((res, rej) => {
      if (shuttingDown || reader.stream === undefined) {
        res(true);
        return;
      }
      readerRead(reader, {
        chunk: (v: unknown) => {
          currentWrite = writerWrite(writer, v);
          handled(currentWrite);
          currentWrite = currentWrite.then(noop, noop);
          res(false);
        },
        close: () => res(true),
        error: rej,
      });
    }));
  };
  const pipeLoop = (): void => {
    pipeStep().then((done: boolean) => { if (!done) pipeLoop(); }, noop);
  };
  pipeLoop();
  return result.promise;
}

// =====================================================================================================================
// WritableStream
// =====================================================================================================================

interface AbortRequest { d: Deferred<undefined>; reason: unknown; wasAlreadyErroring: boolean }
interface WSState {
  ended?: Deferred<undefined>;   // as RSState's
  state: string;  // "writable" | "closed" | "erroring" | "errored"
  storedError: unknown;
  writer: WriterState | undefined;
  controller: WSCState;
  backpressure: boolean;
  closeRequest: Deferred<undefined> | undefined;
  inFlightWriteRequest: WriteRequest | undefined;
  inFlightCloseRequest: Deferred<undefined> | undefined;
  pendingAbortRequest: AbortRequest | undefined;
  writeRequests: WriteRequest[];
}
interface WriterState { stream: WSState | undefined; ready: Deferred<undefined>; closed: Deferred<undefined> }
interface WSCState extends SizedQueue {
  stream: WSState;
  started: boolean;
  hwm: number;
  size: ((c: unknown) => number) | undefined;
  abortController: AbortController;
  writeAlgorithm: ((chunk: unknown) => Promise<unknown>) | undefined;
  closeAlgorithm: (() => Promise<unknown>) | undefined;
  abortAlgorithm: ((r: unknown) => Promise<unknown>) | undefined;
}
const CLOSE_SENTINEL = {};
const wsStates = new WeakMap<object, WSState>();
const writerStates = new WeakMap<object, WriterState>();
const wscStates = new WeakMap<object, WSCState>();

function ws(s: unknown): WSState {
  const st = typeof s === "object" && s !== null ? wsStates.get(s) : undefined;
  if (st === undefined) throw invalidArgType("this", "WritableStream", s);
  return st;
}
export function isWritableStream(s: unknown): boolean {
  return typeof s === "object" && s !== null && wsStates.has(s);
}
function wsLocked(s: WSState): boolean {
  return s.writer !== undefined;
}
function wsCloseQueuedOrInFlight(s: WSState): boolean {
  return s.closeRequest !== undefined || s.inFlightCloseRequest !== undefined;
}
function wsHasOperationMarkedInFlight(s: WSState): boolean {
  return s.inFlightWriteRequest !== undefined || s.inFlightCloseRequest !== undefined;
}
function wsAbort(s: WSState, reason: unknown): Promise<undefined> {
  if (s.state === "closed" || s.state === "errored") return Promise.resolve(undefined);
  s.controller.abortController.abort(reason);
  const state = s.state as string;
  if (state === "closed" || state === "errored") return Promise.resolve(undefined);
  if (s.pendingAbortRequest !== undefined) return s.pendingAbortRequest.d.promise;
  const was = state === "erroring";
  const d = defer<undefined>();
  s.pendingAbortRequest = { d, reason: was ? undefined : reason, wasAlreadyErroring: was };
  if (!was) wsStartErroring(s, reason);
  return d.promise;
}
function wsClose(s: WSState): Promise<undefined> {
  if (s.state === "closed" || s.state === "errored") return Promise.reject(invalidState("WritableStream is closed"));
  const d = defer<undefined>();
  s.closeRequest = d;
  const w = s.writer;
  if (w !== undefined && s.backpressure && s.state === "writable") w.ready.resolve(undefined);
  const c = s.controller;
  enqueueValueWithSize(c, CLOSE_SENTINEL, 0);
  wscAdvanceQueueIfNeeded(c);
  return d.promise;
}
function wsDealWithRejection(s: WSState, e: unknown): void {
  if (s.state === "writable") {
    wsStartErroring(s, e);
    return;
  }
  wsFinishErroring(s);
}
function wsStartErroring(s: WSState, reason: unknown): void {
  const c = s.controller;
  s.state = "erroring";
  s.storedError = reason;
  const w = s.writer;
  if (w !== undefined) writerEnsureReadyRejected(w, reason);
  if (!wsHasOperationMarkedInFlight(s) && c.started) wsFinishErroring(s);
}
function wsFinishErroring(s: WSState): void {
  s.state = "errored";
  resetQueue(s.controller);
  const err = s.storedError;
  const reqs = s.writeRequests;
  s.writeRequests = [];
  for (const d of reqs) d.reject(err);
  const ar = s.pendingAbortRequest;
  if (ar === undefined) {
    wsRejectCloseAndClosedIfNeeded(s);
    return;
  }
  s.pendingAbortRequest = undefined;
  if (ar.wasAlreadyErroring) {
    ar.d.reject(err);
    wsRejectCloseAndClosedIfNeeded(s);
    return;
  }
  const c = s.controller;
  const abort = c.abortAlgorithm;
  wscClearAlgorithms(c);
  const p = abort === undefined ? Promise.resolve(undefined) : abort(ar.reason);
  p.then(() => {
    ar.d.resolve(undefined);
    wsRejectCloseAndClosedIfNeeded(s);
  }, (r: unknown) => {
    ar.d.reject(r);
    wsRejectCloseAndClosedIfNeeded(s);
  });
}
function wsRejectCloseAndClosedIfNeeded(s: WSState): void {
  if (s.closeRequest !== undefined) {
    s.closeRequest.reject(s.storedError);
    s.closeRequest = undefined;
  }
  if (s.ended !== undefined) s.ended.reject(s.storedError);
  const w = s.writer;
  if (w !== undefined) {
    w.closed.reject(s.storedError);
    handled(w.closed.promise);
  }
}
function wsUpdateBackpressure(s: WSState, bp: boolean): void {
  const w = s.writer;
  if (w !== undefined && bp !== s.backpressure) {
    if (bp) w.ready = defer<undefined>();
    else w.ready.resolve(undefined);
  }
  s.backpressure = bp;
}

function wscClearAlgorithms(c: WSCState): void {
  c.writeAlgorithm = undefined;
  c.closeAlgorithm = undefined;
  c.abortAlgorithm = undefined;
  c.size = undefined;
}
function wscDesiredSize(c: WSCState): number {
  return c.hwm - c.total;
}
function wscBackpressure(c: WSCState): boolean {
  return wscDesiredSize(c) <= 0;
}
function wscErrorIfNeeded(c: WSCState, e: unknown): void {
  if (c.stream.state === "writable") wscError(c, e);
}
function wscError(c: WSCState, e: unknown): void {
  wscClearAlgorithms(c);
  wsStartErroring(c.stream, e);
}
function wscAdvanceQueueIfNeeded(c: WSCState): void {
  const s = c.stream;
  if (!c.started || s.inFlightWriteRequest !== undefined) return;
  if (s.state === "erroring") {
    wsFinishErroring(s);
    return;
  }
  if (queueLength(c) === 0) return;
  const v = peekQueueValue(c);
  if (v === CLOSE_SENTINEL) wscProcessClose(c);
  else wscProcessWrite(c, v);
}
function wscProcessClose(c: WSCState): void {
  const s = c.stream;
  s.inFlightCloseRequest = s.closeRequest;
  s.closeRequest = undefined;
  dequeueValue(c);
  const close = c.closeAlgorithm;
  wscClearAlgorithms(c);
  const p = close === undefined ? Promise.resolve(undefined) : close();
  p.then(() => {
    (s.inFlightCloseRequest as Deferred<undefined>).resolve(undefined);
    s.inFlightCloseRequest = undefined;
    if (s.state === "erroring") {
      s.storedError = undefined;
      if (s.pendingAbortRequest !== undefined) {
        s.pendingAbortRequest.d.resolve(undefined);
        s.pendingAbortRequest = undefined;
      }
    }
    s.state = "closed";
    if (s.ended !== undefined) s.ended.resolve(undefined);
    const w = s.writer;
    if (w !== undefined) w.closed.resolve(undefined);
  }, (e: unknown) => {
    (s.inFlightCloseRequest as Deferred<undefined>).reject(e);
    s.inFlightCloseRequest = undefined;
    if (s.pendingAbortRequest !== undefined) {
      s.pendingAbortRequest.d.reject(e);
      s.pendingAbortRequest = undefined;
    }
    wsDealWithRejection(s, e);
  });
}
function wscProcessWrite(c: WSCState, chunk: unknown): void {
  const s = c.stream;
  s.inFlightWriteRequest = s.writeRequests.shift();
  const write = c.writeAlgorithm;
  const p = write === undefined ? Promise.resolve(undefined) : write(chunk);
  p.then(() => {
    (s.inFlightWriteRequest as WriteRequest).resolve(undefined);
    s.inFlightWriteRequest = undefined;
    dequeueValue(c);
    if (!wsCloseQueuedOrInFlight(s) && s.state === "writable") wsUpdateBackpressure(s, wscBackpressure(c));
    wscAdvanceQueueIfNeeded(c);
  }, (e: unknown) => {
    if (s.state === "writable") wscClearAlgorithms(c);
    (s.inFlightWriteRequest as WriteRequest).reject(e);
    s.inFlightWriteRequest = undefined;
    wsDealWithRejection(s, e);
  });
}

function wscOf(c: unknown): WSCState {
  const st = typeof c === "object" && c !== null ? wscStates.get(c) : undefined;
  if (st === undefined) throw invalidArgType("this", "WritableStreamDefaultController", c);
  return st;
}
export class WritableStreamDefaultController {
  constructor() {
    if (!constructingController) throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  get signal(): AbortSignal {
    return wscOf(this).abortController.signal;
  }
  error(e?: unknown): void {
    const c = wscOf(this);
    if (c.stream.state !== "writable") return;
    wscError(c, e);
  }
}
Object.defineProperty(WritableStreamDefaultController.prototype, Symbol.toStringTag, { value: "WritableStreamDefaultController", configurable: true });

function setUpWritableController(s: WSState, start: (c: object) => unknown, write: ((chunk: unknown, c: object) => Promise<unknown>) | undefined,
                                 close: (() => Promise<unknown>) | undefined, abort: ((r: unknown) => Promise<unknown>) | undefined,
                                 hwm: number, size: (c: unknown) => number): void {
  constructingController = true;
  let obj: object;
  try {
    obj = new WritableStreamDefaultController();
  } finally {
    constructingController = false;
  }
  const c: WSCState = {
    queue: [], sizes: [], head: 0, total: 0, stream: s, started: false, hwm, size, abortController: new AbortController(),
    writeAlgorithm: write === undefined ? undefined : (chunk: unknown) => write(chunk, obj), closeAlgorithm: close, abortAlgorithm: abort,
  };
  wscStates.set(obj, c);
  s.controller = c;
  wsUpdateBackpressure(s, wscBackpressure(c));
  const r = start(obj);
  Promise.resolve(r).then(() => {
    c.started = true;
    wscAdvanceQueueIfNeeded(c);
  }, (e: unknown) => {
    c.started = true;
    wsDealWithRejection(s, e);
  });
}

let creatingWritable = false;
export class WritableStream<W = any> {
  constructor(sink?: unknown, strategy?: unknown) {
    const s: WSState = {
      state: "writable", storedError: undefined, writer: undefined, controller: undefined as unknown as WSCState, backpressure: false,
      closeRequest: undefined, inFlightWriteRequest: undefined, inFlightCloseRequest: undefined, pendingAbortRequest: undefined, writeRequests: [],
    };
    wsStates.set(this, s);
    if (creatingWritable) return;
    checkObjectArg(sink, "sink");
    checkObjectArg(strategy, "strategy");
    const snk: any = sink === undefined || sink === null ? {} : sink;
    if (snk.type !== undefined) throw argValueRange("sink.type", snk.type);
    const start = getMethod(snk, "start", "sink");
    const write = getMethod(snk, "write", "sink");
    const close = getMethod(snk, "close", "sink");
    const abort = getMethod(snk, "abort", "sink");
    const size = extractSize(strategy);
    const hwm = extractHighWaterMark(strategy, 1);
    setUpWritableController(s, (c: object) => (start === undefined ? undefined : start.call(snk, c)),
      write === undefined ? undefined : (chunk: unknown, c: object) => promiseCall(write, snk, [chunk, c]),
      close === undefined ? undefined : () => promiseCall(close, snk, []),
      abort === undefined ? undefined : (r: unknown) => promiseCall(abort, snk, [r]), hwm, size);
  }
  get locked(): boolean {
    return wsLocked(ws(this));
  }
  abort(reason?: unknown): Promise<undefined> {
    let s: WSState;
    try {
      s = ws(this);
    } catch (e) {
      return Promise.reject(e);
    }
    if (wsLocked(s)) return Promise.reject(invalidState("WritableStream is locked"));
    return wsAbort(s, reason);
  }
  close(): Promise<undefined> {
    let s: WSState;
    try {
      s = ws(this);
    } catch (e) {
      return Promise.reject(e);
    }
    if (wsLocked(s)) return Promise.reject(invalidState("WritableStream is locked"));
    if (wsCloseQueuedOrInFlight(s)) return Promise.reject(invalidState("Failure closing WritableStream"));
    return wsClose(s);
  }
  getWriter(): WritableStreamDefaultWriter {
    ws(this);
    return new WritableStreamDefaultWriter(this);
  }
}
Object.defineProperty(WritableStream.prototype, Symbol.toStringTag, { value: "WritableStream", configurable: true });
endedGetter(WritableStream.prototype, (o) => wsStates.get(o) as WSState);

export function createWritableStream(start: (c: object) => unknown, write: ((chunk: unknown, c: object) => Promise<unknown>) | undefined,
                                     close: (() => Promise<unknown>) | undefined, abort: ((r: unknown) => Promise<unknown>) | undefined,
                                     hwm: number, size: (c: unknown) => number): WritableStream {
  creatingWritable = true;
  let obj: WritableStream;
  try {
    obj = new WritableStream();
  } finally {
    creatingWritable = false;
  }
  setUpWritableController(ws(obj), start, write, close, abort, hwm, size);
  return obj;
}

function newWriterState(s: WSState): WriterState {
  if (wsLocked(s)) throw invalidState("WritableStream is locked");
  const w: WriterState = { stream: s, ready: defer<undefined>(), closed: defer<undefined>() };
  s.writer = w;
  const st = s.state;
  if (st === "writable") {
    if (!wsCloseQueuedOrInFlight(s) && s.backpressure) { /* ready stays pending */ } else w.ready.resolve(undefined);
  } else if (st === "erroring") {
    w.ready.reject(s.storedError);
    handled(w.ready.promise);
  } else if (st === "closed") {
    w.ready.resolve(undefined);
    w.closed.resolve(undefined);
  } else {
    w.ready.reject(s.storedError);
    handled(w.ready.promise);
    w.closed.reject(s.storedError);
    handled(w.closed.promise);
  }
  return w;
}
function writerEnsureReadyRejected(w: WriterState, e: unknown): void {
  if (!w.ready.settled) w.ready.reject(e);
  else w.ready = rejectedDeferred<undefined>(e);
  handled(w.ready.promise);
}
function writerEnsureClosedRejected(w: WriterState, e: unknown): void {
  if (!w.closed.settled) w.closed.reject(e);
  else w.closed = rejectedDeferred<undefined>(e);
  handled(w.closed.promise);
}
function writerRelease(w: WriterState): void {
  const s = w.stream;
  if (s === undefined) return;
  const err = invalidState("Writer has been released");
  writerEnsureReadyRejected(w, err);
  writerEnsureClosedRejected(w, err);
  s.writer = undefined;
  w.stream = undefined;
}
function writerWrite(w: WriterState, chunk: unknown): Promise<undefined> {
  const s = w.stream as WSState;
  const c = s.controller;
  let size = 1;
  if (c.size !== undefined) {
    try {
      size = c.size(chunk);
    } catch (e) {
      wscErrorIfNeeded(c, e);
      size = 1;
    }
  }
  if (s !== w.stream) return Promise.reject(invalidState("Writer has been released"));
  if (s.state === "errored") return Promise.reject(s.storedError);
  if (wsCloseQueuedOrInFlight(s) || s.state === "closed") return Promise.reject(invalidState("WritableStream is closed"));
  if (s.state === "erroring") return Promise.reject(s.storedError);
  const d = defer<undefined>();
  s.writeRequests.push(d);
  try {
    enqueueValueWithSize(c, chunk, size);
  } catch (e) {
    wscErrorIfNeeded(c, e);
    return d.promise;
  }
  if (!wsCloseQueuedOrInFlight(s) && s.state === "writable") wsUpdateBackpressure(s, wscBackpressure(c));
  wscAdvanceQueueIfNeeded(c);
  return d.promise;
}
// node:stream's web adapters (internal/webstreams_adapters.ts): Node's writableStreamDefaultWriterWriteWithRequest — a
// write whose request is the caller's tracker (`pending` counts its queued writes; a write that cannot proceed latches
// `failed` / `failure` instead of rejecting)
export interface WriteTracker extends WriteRequest { pending: number; failed: boolean; failure: unknown }
export function writerWriteWithRequest(writer: WritableStreamDefaultWriter, chunk: unknown, req: WriteTracker): void {
  const w = wtr(writer);
  const s = w.stream as WSState;
  const c = s.controller;
  let size = 1;
  if (c.size !== undefined) {
    try {
      size = c.size(chunk);
    } catch (e) {
      wscErrorIfNeeded(c, e);
      size = 1;
    }
  }
  if (s !== w.stream) {
    req.failed = true;
    req.failure = invalidState("Mismatched WritableStreams");
    return;
  }
  if (s.state === "errored" || s.state === "erroring") {
    req.failed = true;
    req.failure = s.storedError;
    return;
  }
  if (wsCloseQueuedOrInFlight(s) || s.state === "closed") {
    req.failed = true;
    req.failure = invalidState("WritableStream is closed");
    return;
  }
  s.writeRequests.push(req);
  req.pending++;
  try {
    enqueueValueWithSize(c, chunk, size);
  } catch (e) {
    wscErrorIfNeeded(c, e);
    return;
  }
  if (!wsCloseQueuedOrInFlight(s) && s.state === "writable") wsUpdateBackpressure(s, wscBackpressure(c));
  wscAdvanceQueueIfNeeded(c);
}
// Node's readableStreamDefaultReaderRead with the caller's (reused) read request
export interface AdapterReadRequest { chunk: (v: unknown) => void; close: () => void; error: (e: unknown) => void }
export function readerReadWithRequest(reader: ReadableStreamDefaultReader, req: AdapterReadRequest): void {
  readerRead(rdr(reader), req);
}

function writerCloseWithErrorPropagation(w: WriterState): Promise<undefined> {
  const s = w.stream as WSState;
  if (wsCloseQueuedOrInFlight(s) || s.state === "closed") return Promise.resolve(undefined);
  if (s.state === "errored") return Promise.reject(s.storedError);
  return wsClose(s);
}

export class WritableStreamDefaultWriter {
  constructor(stream?: unknown) {
    if (!isWritableStream(stream)) throw invalidArgType("stream", "WritableStream", stream);
    writerStates.set(this, newWriterState(ws(stream)));
  }
  get closed(): Promise<undefined> {
    return wtr(this).closed.promise;
  }
  get ready(): Promise<undefined> {
    return wtr(this).ready.promise;
  }
  get desiredSize(): number | null {
    const w = wtr(this);
    const s = w.stream;
    if (s === undefined) throw invalidState("Writer is not bound to a WritableStream");
    if (s.state === "errored" || s.state === "erroring") return null;
    if (s.state === "closed") return 0;
    return wscDesiredSize(s.controller);
  }
  abort(reason?: unknown): Promise<undefined> {
    const w = wtr(this);
    if (w.stream === undefined) return Promise.reject(invalidState("Writer is not bound to a WritableStream"));
    return wsAbort(w.stream, reason);
  }
  close(): Promise<undefined> {
    const w = wtr(this);
    const s = w.stream;
    if (s === undefined) return Promise.reject(invalidState("Writer is not bound to a WritableStream"));
    if (wsCloseQueuedOrInFlight(s)) return Promise.reject(invalidState("Failure to close WritableStream"));
    return wsClose(s);
  }
  releaseLock(): void {
    const w = wtr(this);
    if (w.stream === undefined) return;
    writerRelease(w);
  }
  write(chunk?: unknown): Promise<undefined> {
    const w = wtr(this);
    if (w.stream === undefined) return Promise.reject(invalidState("Writer is not bound to a WritableStream"));
    return writerWrite(w, chunk);
  }
}
Object.defineProperty(WritableStreamDefaultWriter.prototype, Symbol.toStringTag, { value: "WritableStreamDefaultWriter", configurable: true });
function wtr(w: unknown): WriterState {
  const st = typeof w === "object" && w !== null ? writerStates.get(w) : undefined;
  if (st === undefined) throw invalidArgType("this", "WritableStreamDefaultWriter", w);
  return st;
}

// =====================================================================================================================
// TransformStream
// =====================================================================================================================

interface TSState {
  readable: ReadableStream;
  writable: WritableStream;
  rc: object;     // the readable side's controller
  backpressure: boolean | undefined;
  backpressureChange: Deferred<undefined> | undefined;
  controller: TSCState;
}
interface TSCState {
  stream: TSState;
  transformAlgorithm: ((chunk: unknown) => Promise<unknown>) | undefined;
  flushAlgorithm: (() => Promise<unknown>) | undefined;
  cancelAlgorithm: ((r: unknown) => Promise<unknown>) | undefined;
  finish: Promise<undefined> | undefined;
}
const tsStates = new WeakMap<object, TSState>();
const tscStates = new WeakMap<object, TSCState>();

function tsOf(t: unknown): TSState {
  const st = typeof t === "object" && t !== null ? tsStates.get(t) : undefined;
  if (st === undefined) throw invalidArgType("this", "TransformStream", t);
  return st;
}
function tscOf(c: unknown): TSCState {
  const st = typeof c === "object" && c !== null ? tscStates.get(c) : undefined;
  if (st === undefined) throw invalidArgType("this", "TransformStreamDefaultController", c);
  return st;
}
function tsSetBackpressure(t: TSState, bp: boolean): void {
  if (t.backpressureChange !== undefined) t.backpressureChange.resolve(undefined);
  t.backpressureChange = defer<undefined>();
  t.backpressure = bp;
}
function tscClearAlgorithms(c: TSCState): void {
  c.transformAlgorithm = undefined;
  c.flushAlgorithm = undefined;
  c.cancelAlgorithm = undefined;
}
function tsUnblockWrite(t: TSState): void {
  if (t.backpressure) tsSetBackpressure(t, false);
}
function tsErrorWritableAndUnblockWrite(t: TSState, e: unknown): void {
  tscClearAlgorithms(t.controller);
  wscErrorIfNeeded(ws(t.writable).controller, e);
  tsUnblockWrite(t);
}
function tsError(t: TSState, e: unknown): void {
  rscError(rscOf(t.rc), e);
  tsErrorWritableAndUnblockWrite(t, e);
}
function tscEnqueue(c: TSCState, chunk: unknown): void {
  const t = c.stream;
  const rc = rscOf(t.rc);
  if (!rscCanCloseOrEnqueue(rc)) throw invalidState("Unable to enqueue");
  try {
    rscEnqueue(rc, chunk);
  } catch (e) {
    tsErrorWritableAndUnblockWrite(t, e);
    throw rs(t.readable).storedError;
  }
  const bp = !rscShouldCallPull(rc);
  if (bp !== t.backpressure) tsSetBackpressure(t, true);
}
function tscTerminate(c: TSCState): void {
  const t = c.stream;
  rscClose(rscOf(t.rc));
  tsErrorWritableAndUnblockWrite(t, invalidState("TransformStream terminated"));
}
function tscPerformTransform(c: TSCState, chunk: unknown): Promise<unknown> {
  const f = c.transformAlgorithm;
  const p = f === undefined ? Promise.resolve(undefined) : f(chunk);
  return p.then(undefined, (r: unknown) => {
    tsError(c.stream, r);
    throw r;
  });
}

export class TransformStreamDefaultController {
  constructor() {
    if (!constructingController) throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  get desiredSize(): number | null {
    return rscDesiredSize(rscOf(tscOf(this).stream.rc));
  }
  enqueue(chunk?: unknown): void {
    tscEnqueue(tscOf(this), chunk);
  }
  error(reason?: unknown): void {
    tsError(tscOf(this).stream, reason);
  }
  terminate(): void {
    tscTerminate(tscOf(this));
  }
}
Object.defineProperty(TransformStreamDefaultController.prototype, Symbol.toStringTag, { value: "TransformStreamDefaultController", configurable: true });

export class TransformStream<I = any, O = any> {
  constructor(transformer?: unknown, writableStrategy?: unknown, readableStrategy?: unknown) {
    checkObjectArg(transformer, "transformer");
    checkObjectArg(writableStrategy, "writableStrategy");
    checkObjectArg(readableStrategy, "readableStrategy");
    const tr: any = transformer === undefined || transformer === null ? {} : transformer;
    if (tr.readableType !== undefined) throw argValueRange("transformer.readableType", tr.readableType);
    if (tr.writableType !== undefined) throw argValueRange("transformer.writableType", tr.writableType);
    const start = getMethod(tr, "start", "transformer");
    const transform = getMethod(tr, "transform", "transformer");
    const flush = getMethod(tr, "flush", "transformer");
    const cancel = getMethod(tr, "cancel", "transformer");
    const rHwm = extractHighWaterMark(readableStrategy, 0);
    const rSize = extractSize(readableStrategy);
    const wHwm = extractHighWaterMark(writableStrategy, 1);
    const wSize = extractSize(writableStrategy);
    const startPromise = defer<undefined>();
    const t = initTransform(this, startPromise.promise, wHwm, wSize, rHwm, rSize);
    const ctrl = t.controller;
    const cobj = tscObject(ctrl);
    ctrl.transformAlgorithm = transform === undefined
      ? (chunk: unknown) => {
        try {
          tscEnqueue(ctrl, chunk);
          return Promise.resolve(undefined);
        } catch (e) {
          return Promise.reject(e);
        }
      }
      : (chunk: unknown) => promiseCall(transform, tr, [chunk, cobj]);
    ctrl.flushAlgorithm = flush === undefined ? () => Promise.resolve(undefined) : () => promiseCall(flush, tr, [cobj]);
    ctrl.cancelAlgorithm = cancel === undefined ? () => Promise.resolve(undefined) : (r: unknown) => promiseCall(cancel, tr, [r]);
    if (start !== undefined) startPromise.resolve(start.call(tr, cobj));
    else startPromise.resolve(undefined);
  }
  get readable(): ReadableStream {
    return tsOf(this).readable;
  }
  get writable(): WritableStream {
    return tsOf(this).writable;
  }
}
Object.defineProperty(TransformStream.prototype, Symbol.toStringTag, { value: "TransformStream", configurable: true });

const tscObjects = new WeakMap<TSCState, object>();
function tscObject(c: TSCState): object {
  return tscObjects.get(c) as object;
}

function initTransform(self: object, startPromise: Promise<undefined>, wHwm: number, wSize: (c: unknown) => number, rHwm: number, rSize: (c: unknown) => number): TSState {
  const t: TSState = {
    readable: undefined as unknown as ReadableStream, writable: undefined as unknown as WritableStream, rc: undefined as unknown as object,
    backpressure: undefined, backpressureChange: undefined, controller: undefined as unknown as TSCState,
  };
  tsStates.set(self, t);
  const startAlg = (): Promise<undefined> => startPromise;
  t.writable = createWritableStream(startAlg, (chunk: unknown) => {
    const c = t.controller;
    if (t.backpressure) {
      return (t.backpressureChange as Deferred<undefined>).promise.then(() => {
        const w = ws(t.writable);
        if (w.state === "erroring") throw w.storedError;
        return tscPerformTransform(c, chunk);
      });
    }
    return tscPerformTransform(c, chunk);
  }, () => {
    // TransformStreamDefaultSinkCloseAlgorithm
    const c = t.controller;
    if (c.finish !== undefined) return c.finish;
    const flush = c.flushAlgorithm;
    const p = flush === undefined ? Promise.resolve(undefined) : flush();
    tscClearAlgorithms(c);
    const d = defer<undefined>();
    c.finish = d.promise;
    p.then(() => {
      const r = rs(t.readable);
      if (r.state === "errored") d.reject(r.storedError);
      else {
        rscClose(rscOf(t.rc));
        d.resolve(undefined);
      }
    }, (e: unknown) => {
      rscError(rscOf(t.rc), e);
      d.reject(e);
    });
    return d.promise;
  }, (reason: unknown) => {
    // TransformStreamDefaultSinkAbortAlgorithm
    const c = t.controller;
    if (c.finish !== undefined) return c.finish;
    const cancel = c.cancelAlgorithm;
    const p = cancel === undefined ? Promise.resolve(undefined) : cancel(reason);
    tscClearAlgorithms(c);
    const d = defer<undefined>();
    c.finish = d.promise;
    p.then(() => {
      const r = rs(t.readable);
      if (r.state === "errored") d.reject(r.storedError);
      else {
        rscError(rscOf(t.rc), reason);
        d.resolve(undefined);
      }
    }, (e: unknown) => {
      rscError(rscOf(t.rc), e);
      d.reject(e);
    });
    return d.promise;
  }, wHwm, wSize);
  t.readable = createReadableStream((c: object) => {
    t.rc = c;
    return startAlg();
  }, () => {
    tsSetBackpressure(t, false);
    return (t.backpressureChange as Deferred<undefined>).promise;
  }, (reason: unknown) => {
    // TransformStreamDefaultSourceCancelAlgorithm
    const c = t.controller;
    if (c.finish !== undefined) return c.finish;
    const cancel = c.cancelAlgorithm;
    const p = cancel === undefined ? Promise.resolve(undefined) : cancel(reason);
    tscClearAlgorithms(c);
    const d = defer<undefined>();
    c.finish = d.promise;
    p.then(() => {
      const w = ws(t.writable);
      if (w.state === "errored") d.reject(w.storedError);
      else {
        wscErrorIfNeeded(w.controller, reason);
        tsUnblockWrite(t);
        d.resolve(undefined);
      }
    }, (e: unknown) => {
      wscErrorIfNeeded(ws(t.writable).controller, e);
      tsUnblockWrite(t);
      d.reject(e);
    });
    return d.promise;
  }, rHwm, rSize);
  tsSetBackpressure(t, true);
  constructingController = true;
  let cobj: object;
  try {
    cobj = new TransformStreamDefaultController();
  } finally {
    constructingController = false;
  }
  const c: TSCState = { stream: t, transformAlgorithm: undefined, flushAlgorithm: undefined, cancelAlgorithm: undefined, finish: undefined };
  tscStates.set(cobj, c);
  tscObjects.set(c, cobj);
  t.controller = c;
  return t;
}

// =====================================================================================================================
// queuing strategies, encoding streams
// =====================================================================================================================

function strategyInit(init: unknown): number {
  if (init === null || typeof init !== "object") throw invalidArgType("init", "object", init);
  const h = (init as any).highWaterMark;
  if (h === undefined) throw codedTypeError("ERR_MISSING_OPTION", "options.highWaterMark is required");
  return +h;
}
const hwmOf = new WeakMap<object, number>();
const countSize = function size(): number { return 1; };
const byteSize = function size(chunk: any): number { return chunk.byteLength; };
export class CountQueuingStrategy {
  constructor(init?: unknown) {
    hwmOf.set(this, strategyInit(init));
  }
  get highWaterMark(): number {
    return hwmOf.get(this) as number;
  }
  get size(): (chunk?: unknown) => number {
    return countSize;
  }
}
Object.defineProperty(CountQueuingStrategy.prototype, Symbol.toStringTag, { value: "CountQueuingStrategy", configurable: true });
export class ByteLengthQueuingStrategy {
  constructor(init?: unknown) {
    hwmOf.set(this, strategyInit(init));
  }
  get highWaterMark(): number {
    return hwmOf.get(this) as number;
  }
  get size(): (chunk: any) => number {
    return byteSize;
  }
}
Object.defineProperty(ByteLengthQueuingStrategy.prototype, Symbol.toStringTag, { value: "ByteLengthQueuingStrategy", configurable: true });

const encStreams = new WeakMap<object, TransformStream>();
export class TextEncoderStream {
  constructor() {
    const enc = new TextEncoder();
    let pendingHigh = -1;
    encStreams.set(this, new TransformStream({
      transform(chunk: unknown, c: TransformStreamDefaultController) {
        let s = String(chunk);
        if (pendingHigh >= 0) {
          s = String.fromCharCode(pendingHigh) + s;
          pendingHigh = -1;
        }
        if (s.length > 0) {
          const last = s.charCodeAt(s.length - 1);
          if (last >= 0xd800 && last <= 0xdbff) {
            pendingHigh = last;
            s = s.slice(0, s.length - 1);
          }
        }
        if (s.length > 0) c.enqueue(enc.encode(s));
      },
      flush(c: TransformStreamDefaultController) {
        if (pendingHigh >= 0) c.enqueue(new Uint8Array([0xef, 0xbf, 0xbd]));
      },
    }));
  }
  get encoding(): string {
    return "utf-8";
  }
  get readable(): ReadableStream {
    return (encStreams.get(this) as TransformStream).readable;
  }
  get writable(): WritableStream {
    return (encStreams.get(this) as TransformStream).writable;
  }
}
Object.defineProperty(TextEncoderStream.prototype, Symbol.toStringTag, { value: "TextEncoderStream", configurable: true });

const decoders = new WeakMap<object, TextDecoder>();
export class TextDecoderStream {
  constructor(label?: string, options?: { fatal?: boolean; ignoreBOM?: boolean }) {
    const dec = new TextDecoder(label === undefined ? "utf-8" : label, options);
    decoders.set(this, dec);
    encStreams.set(this, new TransformStream({
      transform(chunk: unknown, c: TransformStreamDefaultController) {
        if (!__tsn2_is_ab(chunk) && !__tsn2_is_view(chunk)) throw invalidArgType("chunk", "ArrayBuffer or ArrayBufferView", chunk);
        const v = dec.decode(chunk as Uint8Array, { stream: true });
        if (v.length > 0) c.enqueue(v);
      },
      flush(c: TransformStreamDefaultController) {
        const v = dec.decode();
        if (v.length > 0) c.enqueue(v);
      },
    }));
  }
  get encoding(): string {
    return (decoders.get(this) as TextDecoder).encoding;
  }
  get fatal(): boolean {
    return (decoders.get(this) as TextDecoder).fatal;
  }
  get ignoreBOM(): boolean {
    return (decoders.get(this) as TextDecoder).ignoreBOM;
  }
  get readable(): ReadableStream {
    return (encStreams.get(this) as TransformStream).readable;
  }
  get writable(): WritableStream {
    return (encStreams.get(this) as TransformStream).writable;
  }
}
Object.defineProperty(TextDecoderStream.prototype, Symbol.toStringTag, { value: "TextDecoderStream", configurable: true });

export class CompressionStream {
  constructor(_format?: unknown) {
    __tsn2_unsupported("new CompressionStream (web streams)");
  }
}
export class DecompressionStream {
  constructor(_format?: unknown) {
    __tsn2_unsupported("new DecompressionStream (web streams)");
  }
}
