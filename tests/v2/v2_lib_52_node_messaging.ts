export {};
// Globals undici reads at module init: MessageEvent / MessagePort / MessageChannel / WebSocket exist with Node's
// shapes; FinalizationRegistry and SharedArrayBuffer are globals; EventSource / localStorage are absent without flags.
import { MessageChannel as WtChannel, MessagePort as WtPort } from "node:worker_threads";

const g = globalThis as any;
for (const k of ["MessageEvent", "MessagePort", "MessageChannel", "WebSocket", "FinalizationRegistry", "SharedArrayBuffer"]) {
  const d = Object.getOwnPropertyDescriptor(globalThis, k)!;
  console.log(k, typeof g[k], d.writable, d.enumerable, d.configurable);
}
for (const k of ["EventSource", "localStorage", "sessionStorage", "Storage"]) console.log(k, typeof g[k], k in globalThis);

const e = new MessageEvent("message", { data: 5 });
console.log(e.type, e.data, JSON.stringify(e.origin), JSON.stringify(e.lastEventId), e.source, e.ports.length, e instanceof Event);
const e2 = new MessageEvent("x");
console.log(e2.data, e2.bubbles);
try { new (MessageEvent as any)(); } catch (err: any) { console.log(err.name, err.code, err.message); }

try { new (MessagePort as any)(); } catch (err: any) { console.log(err.name, err.code, err.message); }
const ch = new MessageChannel();
console.log(Object.keys(ch), ch.port1 instanceof MessagePort, ch.port2 instanceof MessagePort, ch.port1 instanceof EventTarget);
console.log((WtChannel as unknown) === MessageChannel, (WtPort as unknown) === MessagePort);
console.log(WebSocket.CONNECTING, WebSocket.OPEN, WebSocket.CLOSING, WebSocket.CLOSED);

const fr = new FinalizationRegistry((v: unknown) => {});
fr.register({}, 1);
console.log(Object.prototype.toString.call(fr));
