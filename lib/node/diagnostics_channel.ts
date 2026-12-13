// node:diagnostics_channel (v2 built-in module): a port of Node 24's lib/diagnostics_channel.js. Channels by name (one object
// per name), subscribe / unsubscribe / publish (a subscriber's exception is rethrown on the next tick, as Node's
// triggerUncaughtException), runStores, and TracingChannel (traceSync / tracePromise / traceCallback). bindStore /
// unbindStore need AsyncLocalStorage (async context propagation is not in the v2 runtime): not supported yet.
import { invalidArgType, codedTypeError, describeReceived } from "./internal/errors.ts";

declare function __tsn2_unsupported(what: string): never;

type Subscriber = (message: unknown, name: string | symbol) => void;

export class Channel {
  _subscribers: Subscriber[] | undefined = undefined;
  _stores: undefined = undefined;
  name: string | symbol;

  constructor(name: string | symbol) {
    this.name = name;
  }

  get hasSubscribers(): boolean {
    return this._subscribers !== undefined;
  }

  subscribe(subscription: Subscriber): void {
    if (typeof subscription !== "function") throw invalidArgType("subscription", "function", subscription);
    const next = this._subscribers === undefined ? [] : this._subscribers.slice();
    next.push(subscription);
    this._subscribers = next;
  }

  unsubscribe(subscription: Subscriber): boolean {
    if (this._subscribers === undefined) return false;
    const index = this._subscribers.indexOf(subscription);
    if (index === -1) return false;
    const next = this._subscribers.slice();
    next.splice(index, 1);
    // the channel goes back to inactive with its last subscriber
    this._subscribers = next.length === 0 ? undefined : next;
    return true;
  }

  publish(data: unknown): void {
    const subs = this._subscribers;
    if (subs === undefined) return;
    for (let i = 0; i < subs.length; i++) {
      try {
        const onMessage = subs[i];
        onMessage(data, this.name);
      } catch (err) {
        // (not a closure capturing `err`: tests/v2/todo/v2_catch_capture_in_loop.ts)
        process.nextTick(rethrow, err);
      }
    }
  }

  bindStore(store: unknown, transform?: unknown): void {
    __tsn2_unsupported("diagnostics_channel Channel.bindStore (AsyncLocalStorage)");
  }

  unbindStore(store: unknown): boolean {
    return false;
  }

  runStores(data: unknown, fn: (...args: any[]) => unknown, thisArg?: unknown, ...args: unknown[]): unknown {
    if (this._subscribers !== undefined) this.publish(data);
    return fn.apply(thisArg, args);
  }
}

function rethrow(err: unknown): void {
  throw err;
}

const channels = new Map<string | symbol, Channel>();

export function channel(name: string | symbol): Channel {
  const c = channels.get(name);
  if (c !== undefined) return c;
  if (typeof name !== "string" && typeof name !== "symbol") {
    throw codedTypeError("ERR_INVALID_ARG_TYPE", `The "channel" argument must be one of type string or symbol. ${describeReceived(name)}`);
  }
  const ch = new Channel(name);
  channels.set(name, ch);
  return ch;
}

export function subscribe(name: string | symbol, subscription: Subscriber): void {
  channel(name).subscribe(subscription);
}

export function unsubscribe(name: string | symbol, subscription: Subscriber): boolean {
  return channel(name).unsubscribe(subscription);
}

export function hasSubscribers(name: string | symbol): boolean {
  const c = channels.get(name);
  if (c === undefined) return false;
  return c.hasSubscribers;
}

const traceEvents = ["start", "end", "asyncStart", "asyncEnd", "error"];

type TraceHandlers = { start?: Subscriber; end?: Subscriber; asyncStart?: Subscriber; asyncEnd?: Subscriber; error?: Subscriber };

class TracingChannel {
  start: Channel;
  end: Channel;
  asyncStart: Channel;
  asyncEnd: Channel;
  error: Channel;

  constructor(nameOrChannels: unknown) {
    if (typeof nameOrChannels === "string") {
      this.start = channel(`tracing:${nameOrChannels}:start`);
      this.end = channel(`tracing:${nameOrChannels}:end`);
      this.asyncStart = channel(`tracing:${nameOrChannels}:asyncStart`);
      this.asyncEnd = channel(`tracing:${nameOrChannels}:asyncEnd`);
      this.error = channel(`tracing:${nameOrChannels}:error`);
    } else if (typeof nameOrChannels === "object" && nameOrChannels !== null) {
      const o = nameOrChannels as Record<string, unknown>;
      const pick = (n: string): Channel => {
        const c = o[n];
        if (!(c instanceof Channel)) throw invalidArgType(`nameOrChannels.${n}`, "an instance of Channel", c);
        return c;
      };
      this.start = pick("start");
      this.end = pick("end");
      this.asyncStart = pick("asyncStart");
      this.asyncEnd = pick("asyncEnd");
      this.error = pick("error");
    } else {
      throw invalidArgType("nameOrChannels", "string or an instance of TracingChannel or Object", nameOrChannels);
    }
  }

  get hasSubscribers(): boolean {
    return this.start.hasSubscribers || this.end.hasSubscribers || this.asyncStart.hasSubscribers || this.asyncEnd.hasSubscribers || this.error.hasSubscribers;
  }

  private channelOf(name: string): Channel {
    if (name === "start") return this.start;
    if (name === "end") return this.end;
    if (name === "asyncStart") return this.asyncStart;
    if (name === "asyncEnd") return this.asyncEnd;
    return this.error;
  }

  subscribe(handlers: TraceHandlers): void {
    const h = handlers as Record<string, Subscriber | undefined>;
    for (const name of traceEvents) {
      const f = h[name];
      if (!f) continue;
      this.channelOf(name).subscribe(f);
    }
  }

  unsubscribe(handlers: TraceHandlers): boolean {
    const h = handlers as Record<string, Subscriber | undefined>;
    let done = true;
    for (const name of traceEvents) {
      const f = h[name];
      if (!f) continue;
      if (!this.channelOf(name).unsubscribe(f)) done = false;
    }
    return done;
  }

  traceSync(fn: (...args: any[]) => unknown, context: Record<string, unknown> = {}, thisArg?: unknown, ...args: unknown[]): unknown {
    if (!this.hasSubscribers) return fn.apply(thisArg, args);
    const end = this.end;
    const error = this.error;
    return this.start.runStores(context, () => {
      try {
        const result = fn.apply(thisArg, args);
        context.result = result;
        return result;
      } catch (err) {
        context.error = err;
        error.publish(context);
        throw err;
      } finally {
        end.publish(context);
      }
    });
  }

  tracePromise(fn: (...args: any[]) => unknown, context: Record<string, unknown> = {}, thisArg?: unknown, ...args: unknown[]): unknown {
    if (!this.hasSubscribers) return fn.apply(thisArg, args);
    const end = this.end;
    const asyncStart = this.asyncStart;
    const asyncEnd = this.asyncEnd;
    const error = this.error;
    const reject = (err: unknown): Promise<never> => {
      context.error = err;
      error.publish(context);
      asyncStart.publish(context);
      asyncEnd.publish(context);
      return Promise.reject(err);
    };
    const resolve = (result: unknown): unknown => {
      context.result = result;
      asyncStart.publish(context);
      asyncEnd.publish(context);
      return result;
    };
    return this.start.runStores(context, () => {
      try {
        let promise = fn.apply(thisArg, args);
        if (!(promise instanceof Promise)) promise = Promise.resolve(promise);
        return (promise as Promise<unknown>).then(resolve, reject);
      } catch (err) {
        context.error = err;
        error.publish(context);
        throw err;
      } finally {
        end.publish(context);
      }
    });
  }

  traceCallback(fn: (...args: any[]) => unknown, position: number = -1, context: Record<string, unknown> = {}, thisArg?: unknown, ...args: unknown[]): unknown {
    if (!this.hasSubscribers) return fn.apply(thisArg, args);
    const end = this.end;
    const asyncStart = this.asyncStart;
    const asyncEnd = this.asyncEnd;
    const error = this.error;
    const at = position < 0 ? args.length + position : position;
    const callback = args[at];
    if (typeof callback !== "function") throw invalidArgType("callback", "function", callback);
    const wrappedCallback = function (this: unknown, ...cbArgs: unknown[]): void {
      const err = cbArgs[0];
      if (err) {
        context.error = err;
        error.publish(context);
      } else {
        context.result = cbArgs[1];
      }
      asyncStart.runStores(context, () => {
        try {
          return (callback as (...a: unknown[]) => unknown).apply(this, cbArgs);
        } finally {
          asyncEnd.publish(context);
        }
      });
    };
    args.splice(at, 1, wrappedCallback);
    return this.start.runStores(context, () => {
      try {
        return fn.apply(thisArg, args);
      } catch (err) {
        context.error = err;
        error.publish(context);
        throw err;
      } finally {
        end.publish(context);
      }
    });
  }
}

export function tracingChannel(nameOrChannels: unknown): TracingChannel {
  return new TracingChannel(nameOrChannels);
}

export default { channel, hasSubscribers, subscribe, tracingChannel, unsubscribe, Channel };
