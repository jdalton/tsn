// node:async_hooks (v2 built-in module): Node 24's shape. AsyncLocalStorage and AsyncResource are Node 24's (lib/internal/
// async_local_storage/async_context_frame.js, lib/async_hooks.js with no hooks installed) over the runtime's async
// context (rt/tsn2_loop.h tsn2_actx): a frame is a map of the stores, carried by promise reactions, ticks, timers and
// io. What needs Node's async ids — createHook, executionAsyncId / triggerAsyncId / executionAsyncResource, a resource's
// asyncId / triggerAsyncId — is not there yet: it says not supported.
import { invalidArgType, codedRangeError } from "./internal/errors.ts";

declare function __tsn2_unsupported(what: string): never;

export const asyncWrapProviders: Record<string, number> = Object.freeze(
{
  NONE: 0, DIRHANDLE: 1, DNSCHANNEL: 2, ELDHISTOGRAM: 3, FILEHANDLE: 4, FILEHANDLECLOSEREQ: 5,
  BLOBREADER: 6, FSEVENTWRAP: 7, FSREQCALLBACK: 8, FSREQPROMISE: 9, GETADDRINFOREQWRAP: 10, GETNAMEINFOREQWRAP: 11,
  HEAPSNAPSHOT: 12, HTTP2SESSION: 13, HTTP2STREAM: 14, HTTP2PING: 15, HTTP2SETTINGS: 16, HTTPINCOMINGMESSAGE: 17,
  HTTPCLIENTREQUEST: 18, LOCKS: 19, JSSTREAM: 20, JSUDPWRAP: 21, MESSAGEPORT: 22, PIPECONNECTWRAP: 23,
  PIPESERVERWRAP: 24, PIPEWRAP: 25, PROCESSWRAP: 26, PROMISE: 27, QUERYWRAP: 28, QUIC_ENDPOINT: 29,
  QUIC_LOGSTREAM: 30, QUIC_SESSION: 31, QUIC_STREAM: 32, QUIC_UDP: 33, SHUTDOWNWRAP: 34, SIGNALWRAP: 35,
  STATWATCHER: 36, STREAMPIPE: 37, TCPCONNECTWRAP: 38, TCPSERVERWRAP: 39, TCPWRAP: 40, TTYWRAP: 41,
  UDPSENDWRAP: 42, UDPWRAP: 43, SIGINTWATCHDOG: 44, WORKER: 45, WORKERCPUPROFILE: 46, WORKERCPUUSAGE: 47,
  WORKERHEAPPROFILE: 48, WORKERHEAPSNAPSHOT: 49, WORKERHEAPSTATISTICS: 50, WRITEWRAP: 51, ZLIB: 52, CHECKPRIMEREQUEST: 53,
  PBKDF2REQUEST: 54, KEYPAIRGENREQUEST: 55, KEYGENREQUEST: 56, KEYEXPORTREQUEST: 57, ARGON2REQUEST: 58, CIPHERREQUEST: 59,
  DERIVEBITSREQUEST: 60, HASHREQUEST: 61, RANDOMBYTESREQUEST: 62, RANDOMPRIMEREQUEST: 63, SCRYPTREQUEST: 64, SIGNREQUEST: 65,
  TLSWRAP: 66, VERIFYREQUEST: 67,
});

export function createHook(callbacks: unknown): never {
  __tsn2_unsupported("async_hooks.createHook");
}
export function executionAsyncId(): number {
  __tsn2_unsupported("async_hooks.executionAsyncId");
}
export function triggerAsyncId(): number {
  __tsn2_unsupported("async_hooks.triggerAsyncId");
}
export function executionAsyncResource(): object {
  __tsn2_unsupported("async_hooks.executionAsyncResource");
}

declare function __tsn2_actx_get(): Map<unknown, unknown> | undefined;
declare function __tsn2_actx_set(frame: Map<unknown, unknown> | undefined): Map<unknown, unknown> | undefined;

// (a frame is changed only by disable(), as in Node)
export class AsyncLocalStorage<T = unknown> {
  #defaultValue: unknown = undefined;
  #name: string | undefined = undefined;
  constructor(options: any = {}) {
    if (options === null || typeof options !== "object" || Array.isArray(options)) throw invalidArgType("options", "object", options);
    this.#defaultValue = options.defaultValue;
    if (options.name !== undefined) this.#name = `${options.name}`;
  }
  get name(): string {
    return this.#name || "";
  }
  static bind(fn: any): any {
    return AsyncResource.bind(fn);
  }
  static snapshot(): any {
    return AsyncLocalStorage.bind((cb: any, ...args: any[]) => cb(...args));
  }
  disable(): void {
    __tsn2_actx_get()?.delete(this);
  }
  enterWith(data: T): void {
    const frame = new Map<unknown, unknown>(__tsn2_actx_get());
    frame.set(this, data);
    __tsn2_actx_set(frame);
  }
  run<R>(data: T, fn: (...args: any[]) => R, ...args: unknown[]): R {
    const prior = this.getStore();
    if (Object.is(prior, data)) return Reflect.apply(fn, null, args);
    this.enterWith(data);
    try {
      return Reflect.apply(fn, null, args);
    } finally {
      this.enterWith(prior as T);
    }
  }
  exit<R>(fn: (...args: any[]) => R, ...args: unknown[]): R {
    return this.run(undefined as T, fn, ...args);
  }
  getStore(): T | undefined {
    const frame = __tsn2_actx_get();
    if (!frame?.has(this)) return this.#defaultValue as T;
    return frame.get(this) as T;
  }
  withScope(store: T): never {
    return __tsn2_unsupported("AsyncLocalStorage.withScope");
  }
}

export class AsyncResource {
  // the async context of the code that made the resource (Node keeps it under a symbol; nothing reads it but this class)
  #frame: Map<unknown, unknown> | undefined;
  constructor(type: string, opts?: unknown) {
    if (typeof type !== "string") throw invalidArgType("type", "string", type);
    if (typeof opts === "number") {
      if (!Number.isSafeInteger(opts) || opts < -1) throw invalidAsyncId("triggerAsyncId", opts);
    } else if (opts !== undefined && opts !== null) {
      const t = (opts as { triggerAsyncId?: unknown }).triggerAsyncId;
      if (t !== undefined && (typeof t !== "number" || !Number.isSafeInteger(t) || t < -1)) throw invalidAsyncId("triggerAsyncId", t);
    }
    this.#frame = __tsn2_actx_get();
  }
  runInAsyncScope(fn: (...args: any[]) => unknown, thisArg?: unknown, ...args: unknown[]): unknown {
    const prior = __tsn2_actx_set(this.#frame);
    try {
      // the common call (p-queue binds every task this way): a function, no this, no arguments
      if (thisArg === undefined && args.length === 0 && typeof fn === "function") return fn();
      return Reflect.apply(fn, thisArg, args);
    } finally {
      __tsn2_actx_set(prior);
    }
  }
  emitDestroy(): this {
    return this;
  }
  asyncId(): number {
    __tsn2_unsupported("AsyncResource.asyncId");
  }
  triggerAsyncId(): number {
    __tsn2_unsupported("AsyncResource.triggerAsyncId");
  }
  bind(fn: (...args: any[]) => unknown, thisArg?: unknown): (...args: any[]) => unknown {
    if (typeof fn !== "function") throw invalidArgType("fn", "function", fn);
    const resource = this;
    if (thisArg === undefined) {
      return function (this: unknown, ...args: unknown[]): unknown {
        return resource.runInAsyncScope(fn, this, ...args);
      };
    }
    return (...args: unknown[]): unknown => resource.runInAsyncScope(fn, thisArg, ...args);
  }
  static bind(fn: (...args: any[]) => unknown, type?: string, thisArg?: unknown): (...args: any[]) => unknown {
    const t = type || fn.name;
    return new AsyncResource(t || "bound-anonymous-fn").bind(fn, thisArg);
  }
}

function invalidAsyncId(name: string, value: unknown): RangeError {
  return codedRangeError("ERR_INVALID_ASYNC_ID", `Invalid ${name} value: ${String(value)}`);
}

export default {
  AsyncLocalStorage, createHook, executionAsyncId, triggerAsyncId, executionAsyncResource, asyncWrapProviders, AsyncResource,
};
