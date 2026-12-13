// EventEmitter.call(this) in a constructor function that inherits with util.inherits (highland and most pre-class
// libraries): Node's EventEmitter is a function whose call initializes `this`.
import { EventEmitter } from "node:events";
import util from "node:util";
function Stream(this: any, name: string) { EventEmitter.call(this); this.name = name; }
util.inherits(Stream, EventEmitter);
Stream.prototype.send = function (v: number) { this.emit("data", this.name, v); };
const s = new (Stream as any)("s1");
s.on("data", (n: string, v: number) => console.log("data", n, v));
s.send(1); s.send(2);
console.log(s instanceof EventEmitter, s.listenerCount("data"), s.eventNames().join(), s.getMaxListeners());
// fields set before the call, Object.create inheritance, once / off, a second instance that shares nothing
function Late(this: any) { this.a = 1; this.b = 2; EventEmitter.call(this, { captureRejections: false }); this.c = 3; }
Late.prototype = Object.create(EventEmitter.prototype, { constructor: { value: Late, writable: true, configurable: true } });
const l1 = new (Late as any)(), l2 = new (Late as any)();
let hits = 0; const f = () => { hits++; };
l1.once("x", f); l1.on("y", f); l1.emit("x"); l1.emit("x"); l1.emit("y"); l1.off("y", f); l1.emit("y");
console.log(hits, l1.listenerCount("x"), l2.listenerCount("y"), l1.a + l1.b + l1.c, Object.keys(l1).sort().join());
// never initialized: the methods still work (Node initializes lazily)
function Bare(this: any) {}
util.inherits(Bare, EventEmitter);
const b1 = new (Bare as any)(), b2 = new (Bare as any)();
b1.on("e", () => console.log("bare e")); b1.emit("e"); console.log(b2.listenerCount("e"), b2.emit("e"));
try { (EventEmitter as any)(); console.log("no throw"); } catch (e: any) { console.log(e.constructor.name); }
class Sub extends EventEmitter { n = 5; }
const sub = new Sub(); sub.on("z", () => console.log("z", sub.n)); sub.emit("z");
console.log(typeof EventEmitter, new EventEmitter() instanceof EventEmitter, Function.prototype.toString.call(EventEmitter).slice(0, 8) === "function" || Function.prototype.toString.call(EventEmitter).slice(0, 5) === "class");
