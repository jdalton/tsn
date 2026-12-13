// Message globals for v2 (Node 24: MessageEvent from undici, MessagePort / MessageChannel from lib/internal/worker/io.js,
// WebSocket from undici): they exist with Node's shapes so code that reads them at module init (undici) runs. Ports
// cannot carry messages (that needs threads with their own heaps), so postMessage says not supported; WebSocket needs
// the network client, so constructing one says not supported. EventSource / localStorage / sessionStorage / Storage are
// absent in Node 24 without flags, and so are absent here.
import { codedTypeError } from "./errors.ts";
import { defineGlobal } from "./globals.ts";
import { Event, EventTarget } from "./event_target.ts";

declare function __tsn2_unsupported(what: string): never;

interface MessageState { data: unknown; origin: string; lastEventId: string; source: unknown; ports: readonly unknown[] }
const messages = new WeakMap<object, MessageState>();
function me(e: object): MessageState {
  const s = messages.get(e);
  if (s === undefined) throw codedTypeError("ERR_INVALID_THIS", 'Value of "this" must be of type MessageEvent');
  return s;
}

export class MessageEvent extends Event {
  constructor(...args: [type: string, init?: { data?: unknown; origin?: string; lastEventId?: string; source?: unknown; ports?: unknown[]; bubbles?: boolean; cancelable?: boolean; composed?: boolean }]) {
    if (args.length === 0) throw new TypeError("MessageEvent constructor: 1 argument required, but 0 found.");
    const init = args[1];
    super(args[0], init);
    const o: any = init === undefined || init === null ? {} : init;
    messages.set(this, {
      data: o.data === undefined ? null : o.data,
      origin: o.origin === undefined ? "" : String(o.origin),
      lastEventId: o.lastEventId === undefined ? "" : String(o.lastEventId),
      source: o.source === undefined ? null : o.source,
      ports: Object.freeze(o.ports === undefined ? [] : Array.from(o.ports as unknown[])),
    });
  }
  get data(): unknown { return me(this).data; }
  get origin(): string { return me(this).origin; }
  get lastEventId(): string { return me(this).lastEventId; }
  get source(): unknown { return me(this).source; }
  get ports(): readonly unknown[] { return me(this).ports; }
}

let makingPort = false;
export class MessagePort extends EventTarget {
  constructor() {
    if (!makingPort) throw codedTypeError("ERR_CONSTRUCT_CALL_INVALID", "Constructor cannot be called");
    super();
  }
  postMessage(message: unknown, transfer?: unknown): void { __tsn2_unsupported("MessagePort.postMessage"); }
  start(): void {}
  close(): void {}
  ref(): this { return this; }
  unref(): this { return this; }
  hasRef(): boolean { return false; }
}
function newPort(): MessagePort {
  makingPort = true;
  try { return new MessagePort(); } finally { makingPort = false; }
}

export class MessageChannel {
  port1: MessagePort;
  port2: MessagePort;
  constructor() {
    this.port1 = newPort();
    this.port2 = newPort();
  }
}

export class WebSocket extends EventTarget {
  constructor(url: unknown, protocols?: unknown) {
    super();
    __tsn2_unsupported("WebSocket");
  }
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
}

defineGlobal("MessageEvent", MessageEvent);
defineGlobal("MessagePort", MessagePort);
defineGlobal("MessageChannel", MessageChannel);
defineGlobal("WebSocket", WebSocket);
