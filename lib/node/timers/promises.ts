// node:timers/promises (v2 built-in module): setTimeout / setImmediate / setInterval as promises / async iterable,
// scheduler.wait / yield. { signal } cancels as in Node (lib/timers/promises.js: AbortError with the reason as cause);
// { ref: false } unrefs the underlying timer / immediate / interval handle so it does not keep the event loop alive.
import { invalidArgType, AbortError, validateAbortSignal } from "../internal/errors.ts";

type Sig = {
  aborted: boolean;
  reason: unknown;
  addEventListener(t: string, f: () => void, o?: unknown): void;
  removeEventListener(t: string, f: () => void): void;
};

interface ParsedOptions {
  signal: Sig | undefined;
  ref: boolean;
}

function parseOptions(options: unknown): ParsedOptions {
  if (options === undefined) return { signal: undefined, ref: true };
  if (options === null || typeof options !== "object") throw invalidArgType("options", "object", options);
  const o = options as { signal?: unknown; ref?: unknown };
  validateAbortSignal(o.signal, "options.signal");
  if (o.ref !== undefined && typeof o.ref !== "boolean") throw invalidArgType("options.ref", "boolean", o.ref);
  return { signal: o.signal as Sig | undefined, ref: o.ref !== false };
}

function setTimeoutP<T = void>(delay?: number, value?: T, options?: unknown): Promise<T> {
  let opts: ParsedOptions;
  try {
    opts = parseOptions(options);
  } catch (e) {
    return Promise.reject(e);
  }
  const { signal, ref } = opts;
  if (signal !== undefined && signal.aborted) return Promise.reject(new AbortError(undefined, signal.reason));
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => {
      if (signal !== undefined) signal.removeEventListener("abort", oncancel);
      resolve(value as T);
    }, delay);
    if (!ref) t.unref();
    function oncancel(): void {
      clearTimeout(t);
      reject(new AbortError(undefined, signal!.reason));
    }
    if (signal !== undefined) signal.addEventListener("abort", oncancel, { once: true });
  });
}

function setImmediateP<T = void>(value?: T, options?: unknown): Promise<T> {
  let opts: ParsedOptions;
  try {
    opts = parseOptions(options);
  } catch (e) {
    return Promise.reject(e);
  }
  const { signal, ref } = opts;
  if (signal !== undefined && signal.aborted) return Promise.reject(new AbortError(undefined, signal.reason));
  return new Promise<T>((resolve, reject) => {
    const t = setImmediate(() => {
      if (signal !== undefined) signal.removeEventListener("abort", oncancel);
      resolve(value as T);
    });
    if (!ref) t.unref();
    function oncancel(): void {
      clearImmediate(t);
      reject(new AbortError(undefined, signal!.reason));
    }
    if (signal !== undefined) signal.addEventListener("abort", oncancel, { once: true });
  });
}

async function* setIntervalP<T = void>(delay?: number, value?: T, options?: unknown): AsyncGenerator<T, void, unknown> {
  const { signal, ref } = parseOptions(options);
  if (signal !== undefined && signal.aborted) throw new AbortError(undefined, signal.reason);
  let notYielded = 0;
  let callback: (() => void) | undefined;
  const interval = setInterval(() => {
    notYielded++;
    if (callback !== undefined) {
      const cb = callback;
      callback = undefined;
      cb();
    }
  }, delay);
  if (!ref) interval.unref();
  const oncancel = (): void => {
    clearInterval(interval);
    if (callback !== undefined) {
      const cb = callback;
      callback = undefined;
      cb();
    }
  };
  if (signal !== undefined) signal.addEventListener("abort", oncancel, { once: true });
  try {
    while (signal === undefined || !signal.aborted) {
      if (notYielded === 0) {
        await new Promise<void>((resolve) => {
          callback = resolve;
        });
      }
      if (signal !== undefined && signal.aborted) throw new AbortError(undefined, signal.reason);
      notYielded--;
      yield value as T;
    }
    if (signal !== undefined && signal.aborted) throw new AbortError(undefined, signal.reason);
  } finally {
    clearInterval(interval);
    if (signal !== undefined) signal.removeEventListener("abort", oncancel);
  }
}

export { setTimeoutP as setTimeout, setImmediateP as setImmediate, setIntervalP as setInterval };

export const scheduler = {
  wait(delay: number, options?: unknown): Promise<void> {
    return setTimeoutP<void>(delay, undefined, options);
  },
  yield(): Promise<void> {
    return setImmediateP<void>();
  },
};

export default { setTimeout: setTimeoutP, setImmediate: setImmediateP, setInterval: setIntervalP, scheduler: scheduler };
