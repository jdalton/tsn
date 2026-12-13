// node:stream/promises (v2 built-in module): pipeline / finished returning promises (internal/streams.ts).
import {
  PipeItem, isNodeStream, isIterable, isWebStream, __pipelinePromise, __finishedPromise,
} from "../internal/streams.ts";
import type { FinishedOptions } from "../internal/streams.ts";
import { invalidArgType } from "../internal/errors.ts";

declare function __tsn2_unsupported(what: string): never;

async function* syncToAsyncIter(iterable: any): AsyncGenerator<unknown> {
  for (const v of iterable) yield v;
}

// pipeline arguments → items: node/duck-typed streams, iterables, async iterables, and transform functions
export function pipeItems(items: unknown[]): PipeItem[] {
  const out: PipeItem[] = [];
  for (let i = 0; i < items.length; i++) {
    const x = items[i];
    if (isNodeStream(x)) out.push(PipeItem.ofStream(x));
    else if (typeof x === "function") out.push(PipeItem.ofFn(x as (source: AsyncGenerator<unknown>) => AsyncGenerator<unknown>));
    else if (isIterable(x, true)) out.push(PipeItem.ofIter((x as any)[Symbol.asyncIterator]()));
    else if (isIterable(x, false)) out.push(PipeItem.ofIter(syncToAsyncIter(x)));
    else if (isWebStream(x)) __tsn2_unsupported("stream.pipeline with a web stream");
    else throw invalidArgType(`streams[${i}]`, "Stream, Iterable, AsyncIterable, or Function", x);
  }
  return out;
}

export interface PipelineOptions {
  signal?: AbortSignal;
  end?: boolean;
}

// pipeline(...streams[, options])
export function pipeline(...args: unknown[]): Promise<void> {
  let options: PipelineOptions | undefined;
  const last = args[args.length - 1];
  if (last !== null && typeof last === "object" && !isNodeStream(last) && !isIterable(last) && !isWebStream(last)) {
    options = args.pop() as PipelineOptions;
  }
  const items = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args;
  return __pipelinePromise(pipeItems(items), options);
}

export function finished(stream: any, options?: FinishedOptions): Promise<void> {
  return __finishedPromise(stream, options);
}

export default { pipeline: pipeline, finished: finished };
