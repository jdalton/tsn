// `Stream.call(this)` in a constructor function that inherits from require("stream")'s legacy Stream with util.inherits
// (readable-stream 2.x's Readable / Writable, which hash-base / ripemd160 / create-hash load): Node's Stream is a
// function whose call runs EventEmitter's initialization on `this`.
import { Stream } from "node:stream";
import util from "node:util";
function Source(this: any, name: string) { Stream.call(this); this.name = name; this.readable = true; }
util.inherits(Source, Stream);
Source.prototype.send = function (v: number) { this.emit("data", this.name + ":" + v); };
function Sink(this: any, opts: any) { (Stream as any).apply(this, [opts]); this.got = [] as string[]; }
util.inherits(Sink, Stream);
const a = new (Source as any)("a"), b = new (Source as any)("b"), s = new (Sink as any)({});
a.on("data", (x: string) => s.got.push(x));
b.once("data", (x: string) => s.got.push(x));
a.send(1); b.send(2); b.send(3); a.send(4);
console.log(s.got.join(","), a instanceof Stream, s instanceof Stream, a.listenerCount("data"), b.listenerCount("data"));
console.log(a.eventNames().join(), typeof a.pipe, a._events === b._events, Object.keys(s).filter((k) => k[0] != "_").join(","));
try { (Stream as any).call(undefined); console.log("no throw"); } catch (e: any) { console.log("threw", e.constructor.name); }
// the legacy prototype is EventEmitter's plus pipe: no end / destroy / _final / _writev … (readable-stream's Duplex
// copies Writable's methods where `!Duplex.prototype[m]`; its prefinish asks `typeof _final`), while node:stream's own
// streams keep working
const sp = Stream.prototype as any;
console.log(["end", "destroy", "_destroy", "_write", "_final", "_writev", "_construct", "pipe"].map((k) => k + ":" + typeof sp[k]).join(" "), "destroyed" in sp, "readableEnded" in sp);
function Half(this: any) { Stream.call(this); }
util.inherits(Half, Stream);
const W = { end() { return "W.end"; }, write() { return "W.write"; } } as any;
for (const k of Object.keys(W)) if (!(Half.prototype as any)[k]) (Half.prototype as any)[k] = W[k];
console.log(new (Half as any)().end(), new (Half as any)().write());
import { Transform, Writable, Readable } from "node:stream";
const rd = new Readable({ read() {} });
rd.on("close", () => console.log("readable closed", rd.destroyed, rd.readableEnded));
rd.destroy();
const up = new Transform({ transform(c: any, _e: string, cb: any) { cb(null, String(c).toUpperCase()); }, flush(cb: any) { this.push("!"); cb(); } });
const parts: string[] = []; up.on("data", (c: any) => parts.push(String(c)));
const w = new Writable({ writev(chunks: any[], cb: any) { parts.push("v" + chunks.length); cb(); }, write(c: any, _e: string, cb: any) { parts.push("w" + String(c)); cb(); }, final(cb: any) { parts.push("final"); cb(); } });
up.write("ab"); up.end("cd"); w.write("1"); w.write("2"); w.write("3"); w.end();
w.on("finish", () => console.log(parts.join(","), typeof (up as any)._final));
