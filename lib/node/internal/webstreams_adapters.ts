// node:stream's web-stream adapters: Readable / Writable / Duplex .fromWeb / .toWeb — a port of Node 24's
// lib/internal/webstreams/adapters.js (the stream <-> web stream parts; the StreamBase / socket ones are not needed by
// these entry points). Loaded only by programs naming fromWeb / toWeb (src/nodelib.rs ON_DEMAND); registers itself
// with internal/streams.ts (__setWebAdapters).
// Kept from the original: the single shared write tracker (writes go through writerWriteWithRequest), the reused read
// request whose chunk is pushed one microtask later, eos with the synchronous callback, destroy <-> cancel / abort, the
// strategies (CountQueuingStrategy in object mode, else byte length or the original's size function).
// Copyright Node.js contributors. MIT license (as Node's lib/).
import { Uint8Array, TextEncoder } from "./bytes.ts";
import {
  ReadableStream, WritableStream, ReadableStreamDefaultReader, WritableStreamDefaultWriter, CountQueuingStrategy,
  ByteLengthQueuingStrategy, isReadableStream, isWritableStream, readerReadWithRequest, writerWriteWithRequest,
} from "./webstreams.ts";
import type { WriteTracker } from "./webstreams.ts";
import {
  Stream, Readable, Writable, Duplex, StreamAbortError, __eos, __setWebAdapters, __isDestroyed, __isReadable, __isWritable,
  __isWritableEnded, __destroyer, __prematureClose,
} from "./streams.ts";
import { Buffer, normalizeEncoding } from "../buffer.ts";
import { invalidArgInstance, invalidArgValue, codedTypeError, describeReceived } from "./errors.ts";
import { validateBoolean, validateObject } from "./validators.ts";
declare function __tsn2_is_ab(v: unknown): boolean;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Cb = (err?: Error | null) => void;

const encoder = new TextEncoder();
const resolved = Promise.resolve();
const noop = (): void => {};

// zlib / brotli failures and premature closes are reported as the web streams' errors (handleKnownInternalErrors)
const ZLIB_FAILURES = new Set(["Z_NEED_DICT", "Z_ERRNO", "Z_STREAM_ERROR", "Z_DATA_ERROR", "Z_MEM_ERROR", "Z_BUF_ERROR", "Z_VERSION_ERROR"]);
function handleKnownInternalErrors(cause: Any): Any {
  const causeCode = cause?.code;
  if (causeCode === "ERR_STREAM_PREMATURE_CLOSE") return new StreamAbortError(undefined, cause);
  if (ZLIB_FAILURES.has(causeCode) || (typeof causeCode === "string" && (causeCode.startsWith("BROTLI_DECODER_ERROR_") || causeCode.startsWith("ERR__ERROR_")))) {
    const error = new TypeError(undefined, { cause }) as Any;
    error.code = causeCode;
    return error;
  }
  return cause;
}

// ERR_INVALID_ARG_TYPE for "stream.Readable" & co.: not a class name, so Node's message reads "must be an stream.Readable"
function invalidArgStream(name: string, what: string, actual: unknown): TypeError {
  return codedTypeError("ERR_INVALID_ARG_TYPE", `The "${name}" argument must be an ${what}. ${describeReceived(actual)}`);
}

function withResolvers<T>(): { promise: Promise<T>; resolve: (v: T) => void; reject: (e: unknown) => void } {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// The one write request shared by every chunk written to the destination WritableStream (createWriteTracker)
interface Tracker extends WriteTracker {
  callback: Cb | undefined;
  error: unknown;
  hasError: boolean;
  dispatching: boolean;
  settle(): void;
}
function createWriteTracker(getDestination: () => Stream): Tracker {
  const t: Tracker = {
    pending: 0,
    failed: false,
    failure: undefined,
    callback: undefined,
    error: undefined,
    hasError: false,
    dispatching: false,
    resolve(_v: undefined): void {
      t.pending--;
      if (!t.dispatching && t.pending === 0 && t.callback !== undefined) t.settle();
    },
    reject(error: unknown): void {
      t.pending--;
      if (!t.hasError) {
        t.hasError = true;
        t.error = error;
      }
      if (!t.dispatching && t.pending === 0 && t.callback !== undefined) t.settle();
    },
    settle(): void {
      const callback = t.callback as Cb;
      t.callback = undefined;
      let error: unknown;
      if (t.hasError) {
        error = t.error;
        t.hasError = false;
        t.error = undefined;
      } else if (t.failed) {
        error = t.failure;
      }
      t.failed = false;
      t.failure = undefined;
      if (error !== undefined) {
        // in a microtask: this can run while the writable stream is mid-transition, and the callback usually destroys
        resolved.then(() => {
          try {
            callback(error as Error);
          } catch (err) {
            process.nextTick(() => __destroyer(getDestination(), err as Error));
          }
        });
        return;
      }
      try {
        callback(error as undefined);
      } catch (err) {
        process.nextTick(() => __destroyer(getDestination(), err as Error));
      }
    },
  };
  return t;
}
function dispatchWrite(writer: WritableStreamDefaultWriter, chunk: unknown, tracker: Tracker): void {
  tracker.dispatching = true;
  writerWriteWithRequest(writer, chunk, tracker);
  tracker.dispatching = false;
  if (tracker.pending === 0) tracker.settle();
}
function dispatchWritev(writer: WritableStreamDefaultWriter, chunks: { chunk: unknown }[], tracker: Tracker): void {
  tracker.dispatching = true;
  for (let i = 0; i < chunks.length; i++) writerWriteWithRequest(writer, chunks[i].chunk, tracker);
  tracker.dispatching = false;
  if (tracker.pending === 0) tracker.settle();
}
// a string chunk written to a byte destination
function encodeChunk(chunk: Any, encoding: string, decodeStrings: boolean, objectMode: boolean): Any {
  if (typeof chunk === "string" && decodeStrings && !objectMode) {
    if (normalizeEncoding(encoding) === "utf8") return encoder.encode(chunk);
    const b = Buffer.from(chunk, encoding as Any);
    return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  }
  return chunk;
}

// Writable.toWeb
function newWritableStreamFromStreamWritable(streamWritable: Any): WritableStream {
  // a Duplex whose writable side is off passes too (a closed WritableStream)
  if (!(streamWritable && typeof streamWritable?.write === "function" && typeof streamWritable?.on === "function")) {
    throw invalidArgStream("streamWritable", "stream.Writable", streamWritable);
  }
  if (__isDestroyed(streamWritable) || !__isWritable(streamWritable)) {
    const writable = new WritableStream();
    writable.close();
    return writable;
  }
  const highWaterMark = streamWritable.writableHighWaterMark;
  const strategy: Any = streamWritable.writableObjectMode
    ? new CountQueuingStrategy({ highWaterMark })
    : { highWaterMark, size(chunk: Any) { return chunk?.byteLength ?? chunk?.length ?? 1; } };
  let controller: Any;
  let backpressurePromise: ReturnType<typeof withResolvers<undefined>> | undefined;
  let closed: ReturnType<typeof withResolvers<undefined>> | undefined;
  function onDrain(): void {
    backpressurePromise?.resolve(undefined);
  }
  const cleanup = __eos(streamWritable, undefined, (error?: Error | null) => {
    error = handleKnownInternalErrors(error);
    cleanup();
    // legacy streams may emit 'error' again after finished
    streamWritable.on("error", () => {});
    if (error != null) {
      backpressurePromise?.reject(error);
      if (closed !== undefined) {
        closed.reject(error);
        closed = undefined;
      }
      controller?.error(error);
      controller = undefined;
      return;
    }
    if (closed !== undefined) {
      closed.resolve(undefined);
      closed = undefined;
      return;
    }
    controller?.error(new StreamAbortError());
    controller = undefined;
  });
  streamWritable.on("drain", onDrain);
  return new WritableStream({
    start(c: Any) { controller = c; },
    write(chunk: Any): Any {
      if (!streamWritable.writableObjectMode && __tsn2_is_ab(chunk)) chunk = new Uint8Array(chunk);
      if (streamWritable.writableNeedDrain || !streamWritable.write(chunk)) {
        backpressurePromise = withResolvers<undefined>();
        if (!streamWritable.writableNeedDrain) backpressurePromise.resolve(undefined);
        return backpressurePromise.promise.finally(() => {
          backpressurePromise = undefined;
        });
      }
    },
    abort(reason: Any) {
      __destroyer(streamWritable, reason);
    },
    close(): Any {
      if (closed === undefined && !__isWritableEnded(streamWritable)) {
        closed = withResolvers<undefined>();
        streamWritable.end();
        return closed.promise;
      }
      controller = undefined;
      return Promise.resolve();
    },
  }, strategy);
}

// Writable.fromWeb
function newStreamWritableFromWritableStream(writableStream: Any, options: Any = {}): Writable {
  if (!isWritableStream(writableStream)) throw invalidArgInstance("writableStream", "WritableStream", writableStream);
  validateObject(options, "options");
  const { highWaterMark, decodeStrings = true, objectMode = false, signal } = options;
  validateBoolean(objectMode, "options.objectMode");
  validateBoolean(decodeStrings, "options.decodeStrings");
  const writer = (writableStream as WritableStream).getWriter() as Any as WritableStreamDefaultWriter;
  let closed = false;
  const writeTracker = createWriteTracker(() => writable);
  const writable: Writable = new Writable({
    highWaterMark,
    objectMode,
    decodeStrings,
    signal,
    writev(chunks: Any, callback: Cb) {
      writeTracker.callback = callback;
      dispatchWritev(writer, chunks, writeTracker);
    },
    write(chunk: Any, encoding: Any, callback: Cb) {
      chunk = encodeChunk(chunk, encoding, decodeStrings, objectMode);
      writeTracker.callback = callback;
      dispatchWrite(writer, chunk, writeTracker);
    },
    destroy(error: Any, callback: Cb) {
      function done(): void {
        try {
          callback(error);
        } catch (e) {
          // out of the promise context: not an unhandled rejection
          process.nextTick(() => { throw e; });
        }
      }
      if (!closed) {
        if (error != null) writer.abort(error).then(done, done);
        else writer.close().then(done, done);
        return;
      }
      done();
    },
    final(callback: Cb) {
      function done(error?: Any): void {
        try {
          callback(error);
        } catch (e) {
          process.nextTick(() => __destroyer(writable, e as Error));
        }
      }
      if (!closed) writer.close().then(done, done);
    },
  } as Any);
  writer.closed.then(() => {
    // the WritableStream closed before the stream.Writable ended
    closed = true;
    if (!__isWritableEnded(writable)) __destroyer(writable, __prematureClose());
  }, (error: Any) => {
    closed = true;
    __destroyer(writable, error);
  });
  return writable;
}

// Readable.toWeb
const errorSentinels = new WeakSet<object>();
function newReadableStreamFromStreamReadable(streamReadable: Any, options: Any = {}): ReadableStream {
  // a Duplex whose readable side is off passes too (a closed ReadableStream)
  if (typeof streamReadable?._readableState !== "object" || streamReadable._readableState === null) {
    throw invalidArgStream("streamReadable", "stream.Readable", streamReadable);
  }
  validateObject(options, "options");
  if (options.type !== undefined && options.type !== "bytes") {
    throw invalidArgValue("options.type", options.type, "must be one of: 'bytes', undefined");
  }
  const isBYOB = options.type === "bytes";
  let controller: Any;
  let wasCanceled = false;
  let strategy: Any;
  const underlyingSource: Any = {
    type: isBYOB ? "bytes" : undefined,
    start(c: Any) { controller = c; },
    cancel(reason: Any) {
      wasCanceled = true;
      __destroyer(streamReadable, reason);
    },
  };
  const readable = __isReadable(streamReadable);
  const objectMode = streamReadable.readableObjectMode;
  if (readable) {
    underlyingSource.pull = function pull(): void {
      streamReadable.resume();
    };
    const highWaterMark = streamReadable.readableHighWaterMark;
    strategy = isBYOB ? { highWaterMark } : options.strategy ?? new (objectMode ? CountQueuingStrategy : ByteLengthQueuingStrategy)({ highWaterMark });
  }
  const readableStream = new ReadableStream(underlyingSource, strategy);
  // a Duplex's readable completion does not wait for a half-open writable side
  let cleanup: () => void = noop;
  cleanup = __eos(streamReadable, { writable: false }, (error?: Error | null) => {
    error = handleKnownInternalErrors(error);
    // (a synchronous callback: cleanup is still the no-op)
    cleanup();
    if (!errorSentinels.has(streamReadable)) {
      // legacy streams may emit 'error' again after finished
      streamReadable.on("error", noop);
      errorSentinels.add(streamReadable);
    }
    if (wasCanceled) return;
    wasCanceled = true;
    if (error) return controller.error(error);
    controller.close();
    if (isBYOB) controller.byobRequest?.respond(0);
  }, true);
  if (wasCanceled) {
    // eos called the callback synchronously
    cleanup();
  } else if (readable) {
    streamReadable.pause();
    streamReadable.on("data", function onData(chunk: Any) {
      if (wasCanceled) return;
      // copy the Buffer off the pool
      if (Buffer.isBuffer(chunk) && !objectMode) chunk = new Uint8Array(chunk);
      controller.enqueue(chunk);
      if (controller.desiredSize <= 0) streamReadable.pause();
    });
  }
  return readableStream;
}

function isEncoding(e: unknown): boolean {
  return typeof e === "string" && Buffer.isEncoding(e);
}

// Readable.fromWeb
function newStreamReadableFromReadableStream(readableStream: Any, options: Any = {}): Readable {
  if (!isReadableStream(readableStream)) throw invalidArgInstance("readableStream", "ReadableStream", readableStream);
  validateObject(options, "options");
  const { highWaterMark, encoding, objectMode = false, signal } = options;
  if (encoding !== undefined && !isEncoding(encoding)) throw invalidArgValue("options.encoding", encoding);
  validateBoolean(objectMode, "options.objectMode");
  const reader = (readableStream as ReadableStream).getReader() as Any as ReadableStreamDefaultReader;
  let closed = false;
  let readRequest: Any;
  let pendingChunk: Any;
  function forwardChunk(): void {
    const chunk = pendingChunk;
    pendingChunk = undefined;
    readable.push(chunk);
  }
  const readable: Readable = new Readable({
    objectMode,
    highWaterMark,
    encoding,
    signal,
    read() {
      // at most one read in flight: one reused request; the chunk is pushed one microtask later (an error or destroy
      // reaching the stream meanwhile wins, as with reader.read()'s reaction)
      readRequest ??= {
        chunk(chunk: Any) {
          pendingChunk = chunk;
          resolved.then(forwardChunk);
        },
        close() {
          readable.push(null);
        },
        error(error: Any) {
          __destroyer(readable, error);
        },
      };
      readerReadWithRequest(reader, readRequest);
    },
    destroy(error: Any, callback: Cb) {
      function done(): void {
        try {
          callback(error);
        } catch (e) {
          process.nextTick(() => { throw e; });
        }
      }
      if (!closed) {
        reader.cancel(error).then(done, done);
        return;
      }
      done();
    },
  } as Any);
  reader.closed.then(() => {
    closed = true;
  }, (error: Any) => {
    closed = true;
    __destroyer(readable, error);
  });
  return readable;
}

// Duplex.toWeb
function newReadableWritablePairFromDuplex(duplex: Any, options: Any = {}): { readable: ReadableStream; writable: WritableStream } {
  if (typeof duplex?._writableState !== "object" || duplex._writableState === null || typeof duplex?._readableState !== "object" || duplex._readableState === null) {
    throw invalidArgStream("duplex", "stream.Duplex", duplex);
  }
  validateObject(options, "options");
  // (DEP0201: options.type is a deprecated alias of options.readableType)
  const readableOptions: Any = { type: options.readableType ?? options.type };
  if (__isDestroyed(duplex)) {
    const writable = new WritableStream();
    const readable = new ReadableStream({ type: readableOptions.type } as Any);
    writable.close();
    readable.cancel();
    return { readable, writable };
  }
  const writable = __isWritable(duplex) ? newWritableStreamFromStreamWritable(duplex) : new WritableStream();
  if (!__isWritable(duplex)) writable.close();
  const readable = __isReadable(duplex) ? newReadableStreamFromStreamReadable(duplex, readableOptions) : new ReadableStream({ type: readableOptions.type } as Any);
  if (!__isReadable(duplex)) readable.cancel();
  return { writable, readable } as Any;
}

// Duplex.fromWeb
function newStreamDuplexFromReadableWritablePair(pair: Any = {}, options: Any = {}): Duplex {
  validateObject(pair, "pair");
  const { readable: readableStream, writable: writableStream } = pair;
  if (!isReadableStream(readableStream)) throw invalidArgInstance("pair.readable", "ReadableStream", readableStream);
  if (!isWritableStream(writableStream)) throw invalidArgInstance("pair.writable", "WritableStream", writableStream);
  validateObject(options, "options");
  const { allowHalfOpen = false, objectMode = false, encoding, decodeStrings = true, highWaterMark, signal } = options;
  validateBoolean(objectMode, "options.objectMode");
  if (encoding !== undefined && !isEncoding(encoding)) throw invalidArgValue("options.encoding", encoding);
  const writer = (writableStream as WritableStream).getWriter() as Any as WritableStreamDefaultWriter;
  const reader = (readableStream as ReadableStream).getReader() as Any as ReadableStreamDefaultReader;
  let writableClosed = false;
  let readableClosed = false;
  let readRequest: Any;
  let pendingChunk: Any;
  const writeTracker = createWriteTracker(() => duplex);
  function forwardChunk(): void {
    const chunk = pendingChunk;
    pendingChunk = undefined;
    duplex.push(chunk);
  }
  const duplex: Duplex = new Duplex({
    allowHalfOpen,
    highWaterMark,
    objectMode,
    encoding,
    decodeStrings,
    signal,
    writev(chunks: Any, callback: Cb) {
      writeTracker.callback = callback;
      dispatchWritev(writer, chunks, writeTracker);
    },
    write(chunk: Any, enc: Any, callback: Cb) {
      chunk = encodeChunk(chunk, enc, decodeStrings, objectMode);
      writeTracker.callback = callback;
      dispatchWrite(writer, chunk, writeTracker);
    },
    final(callback: Cb) {
      function done(error?: Any): void {
        try {
          callback(error);
        } catch (e) {
          process.nextTick(() => __destroyer(duplex, e as Error));
        }
      }
      if (!writableClosed) writer.close().then(done, done);
    },
    read() {
      readRequest ??= {
        chunk(chunk: Any) {
          pendingChunk = chunk;
          resolved.then(forwardChunk);
        },
        close() {
          duplex.push(null);
        },
        error(error: Any) {
          __destroyer(duplex, error);
        },
      };
      readerReadWithRequest(reader, readRequest);
    },
    destroy(error: Any, callback: Cb) {
      function done(): void {
        try {
          callback(error);
        } catch (e) {
          process.nextTick(() => { throw e; });
        }
      }
      async function closeWriter(): Promise<void> {
        if (!writableClosed) await writer.abort(error);
      }
      async function closeReader(): Promise<void> {
        if (!readableClosed) await reader.cancel(error);
      }
      if (!writableClosed || !readableClosed) {
        Promise.all([closeWriter(), closeReader()]).then(done, done);
        return;
      }
      done();
    },
  } as Any);
  writer.closed.then(() => {
    writableClosed = true;
    if (!__isWritableEnded(duplex)) __destroyer(duplex, __prematureClose());
  }, (error: Any) => {
    writableClosed = true;
    readableClosed = true;
    __destroyer(duplex, error);
  });
  reader.closed.then(() => {
    readableClosed = true;
  }, (error: Any) => {
    writableClosed = true;
    readableClosed = true;
    __destroyer(duplex, error);
  });
  return duplex;
}

__setWebAdapters({
  readableFromWeb: newStreamReadableFromReadableStream,
  readableToWeb: newReadableStreamFromStreamReadable,
  writableFromWeb: newStreamWritableFromWritableStream,
  writableToWeb: newWritableStreamFromStreamWritable,
  duplexFromWeb: newStreamDuplexFromReadableWritablePair,
  duplexToWeb: newReadableWritablePairFromDuplex,
});
