// `Stream.call(this[, opts])` in a constructor function that inherits from the legacy Stream of `require("stream")` with
// util.inherits (readable-stream 2.x: `function Readable(options) { … Stream.call(this); }`, loaded by hash-base /
// ripemd160 / create-hash and many pre-class libraries): Node's Stream is a function, `function Stream(opts) {
// EE.call(this, opts); }`. Here Stream is a class, made callable like EventEmitter (events.ts). Loaded only when a
// file of the program calls `Stream.call` / `Stream.apply` and inherits from Stream (src/nodelib.rs
// calls_legacy_stream_in).
import { Stream, Readable, Writable } from "./streams.ts";
import { EventEmitter } from "../events.ts";

declare function __tsn2_class_call(c: unknown, f: unknown): void;

function legacyStream(this: unknown, opts?: unknown): void {
  (EventEmitter as unknown as { call(t: unknown, o: unknown): void }).call(this, opts);
}
__tsn2_class_call(Stream, legacyStream);

// Node's legacy Stream.prototype is EventEmitter's plus pipe. Here Stream (internal/streams.ts) also carries what
// Readable / Writable share — defaults and placeholders — and such a library sees them: readable-stream's Duplex copies
// Writable's methods only where `!Duplex.prototype[method]` (Stream's `end` placeholder won: a Transform's end() did
// nothing, and hash-base's `end(); read()` got null), and it asks `typeof stream._final === 'function'` and
// `stream._writev &&`. So the shared ones move down to Readable.prototype / Writable.prototype (Duplex, Transform and
// the fs / net streams inherit them from there) and the placeholders that only say "the user gave none" go: the streams
// ask userMethod() for those, which answers the same without them. (http's OutgoingMessage extends Stream directly and
// defines its own end / destroy / destroyed; like Node's it then has no _destroy or readable* getters.)
const sp = Stream.prototype as unknown as Record<string, unknown>;
const shared = ["_write", "_destroy", "destroy", "end", "destroyed", "writableEnded", "writableFinished", "readableEnded", "readableDidRead", "readableAborted"];
for (const k of shared) {
  const d = Object.getOwnPropertyDescriptor(sp, k);
  if (d === undefined) continue;
  for (const p of [Readable.prototype, Writable.prototype]) {
    if (!Object.prototype.hasOwnProperty.call(p, k)) Object.defineProperty(p, k, d);
  }
  delete sp[k];
}
delete sp._final;
delete sp._writev;
delete sp._construct;
