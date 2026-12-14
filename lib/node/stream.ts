// node:stream (v2 built-in module): Node 24's streams (internal/streams.ts, adapted from v1's port) and lib/stream.js's functions.
// pipeline items: streams, async generators, and (after the first) async generator functions; the last argument is the callback.
import {
  Stream, Readable, Writable, Duplex, Transform, PassThrough, PipeItem, __pipelineImpl, __eos, __addAbortSignal,
  isNodeStream, __isDestroyed, __getDefaultHighWaterMark, __setDefaultHighWaterMark, __streamIsReadable, __isWritable, __streamIsErrored, __streamIsDisturbed,
} from "./internal/streams.ts";
import type { FinishedOptions } from "./internal/streams.ts";
import * as promisesNs from "./stream/promises.ts";
import { pipeItems } from "./stream/promises.ts";
import { invalidArgType } from "./internal/errors.ts";

type Callback = (err?: Error | null, value?: unknown) => void;

export { Stream, Readable, Writable, Duplex, Transform, PassThrough };
export const promises = promisesNs;

// finished(stream[, options], callback): the cleanup function
export function finished(stream: any, a: unknown, b?: unknown): () => void {
  const options = typeof a === "function" ? undefined : (a as FinishedOptions | undefined);
  const callback = (typeof a === "function" ? a : b) as Callback;
  if (typeof callback !== "function") throw invalidArgType("callback", "function", callback);
  return __eos(stream, options, callback);
}

// pipeline(...streams, callback) / pipeline([streams], callback)
export function pipeline(...args: unknown[]): any {
  const callback = args.pop();
  if (typeof callback !== "function") throw invalidArgType("callback", "function", callback);
  const items = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  return __pipelineImpl(pipeItems(items), callback as Callback);
}

export function addAbortSignal(signal: AbortSignal, stream: any): any {
  return __addAbortSignal(signal, stream);
}
export function getDefaultHighWaterMark(objectMode: boolean): number {
  return __getDefaultHighWaterMark(objectMode);
}
export function setDefaultHighWaterMark(objectMode: boolean, value: number): void {
  __setDefaultHighWaterMark(objectMode, value);
}
// Node lib/internal/streams/utils.js distinguishes a non-stream from a live stream.
export function isDestroyed(stream: unknown): boolean | null {
  return isNodeStream(stream) ? __isDestroyed(stream) : null;
}
export function isReadable(stream: unknown): boolean | null {
  return __streamIsReadable(stream);
}
export function isWritable(stream: unknown): boolean | null {
  return __isWritable(stream);
}
export function isErrored(stream: unknown): boolean {
  return __streamIsErrored(stream);
}
export function isDisturbed(stream: unknown): boolean {
  return __streamIsDisturbed(stream);
}

// the CommonJS shape: require("stream") is the legacy Stream class with everything as its own properties
const statics = Stream as unknown as Record<string, unknown>;
statics.Stream = Stream;
statics.Readable = Readable;
statics.Writable = Writable;
statics.Duplex = Duplex;
statics.Transform = Transform;
statics.PassThrough = PassThrough;
statics.finished = finished;
statics.pipeline = pipeline;
statics.addAbortSignal = addAbortSignal;
statics.getDefaultHighWaterMark = getDefaultHighWaterMark;
statics.setDefaultHighWaterMark = setDefaultHighWaterMark;
statics.isDestroyed = isDestroyed;
statics.isReadable = isReadable;
statics.isWritable = isWritable;
statics.isErrored = isErrored;
statics.isDisturbed = isDisturbed;
statics.promises = promisesNs;
export default Stream;
