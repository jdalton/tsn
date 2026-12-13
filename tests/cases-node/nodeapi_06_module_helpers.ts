// Module-level helpers that were missing: events.getMaxListeners / listenerCount (module-level forms of the EventEmitter statics
// @types/node declares), util.getSystemErrorName / getSystemErrorMessage / toUSVString, and url.urlToHttpOptions.
// events.getEventListeners is not among them: its declared return type is Function[], which a compiled program cannot represent.
import { EventEmitter, getMaxListeners, listenerCount, setMaxListeners, once } from "node:events";
import { getSystemErrorName, getSystemErrorMessage, toUSVString, format } from "node:util";
import { urlToHttpOptions } from "node:url";

// ---- events ----
const ee = new EventEmitter();
const a = () => {};
const b = () => {};
ee.on("x", a);
ee.once("x", b);
console.log("raw listeners:", ee.rawListeners("x").length, "raw is copy:", ee.rawListeners("x") !== ee.rawListeners("x"));
console.log("count:", listenerCount(ee, "x"), listenerCount(ee, "nope"));
console.log("max:", getMaxListeners(ee), EventEmitter.defaultMaxListeners);
setMaxListeners(3, ee);
console.log("max after setMaxListeners(3, ee):", getMaxListeners(ee));
setMaxListeners(11);
console.log("max after setMaxListeners(11):", EventEmitter.defaultMaxListeners);
ee.emit("x");
console.log("after one emit:", listenerCount(ee, "x"), ee.listenerCount("x"));

// ---- util: errno names and messages ----
console.log("names:", getSystemErrorName(-2), getSystemErrorName(-13), getSystemErrorName(-99999));
console.log("messages:", getSystemErrorMessage(-2), getSystemErrorMessage(-13), getSystemErrorMessage(-99999));
for (const bad of [2, 0, 1.5, -0]) {
  try {
    getSystemErrorName(bad);
    console.log("no throw for", bad);
  } catch (e) {
    console.log("throws:", (e as Error).message);
  }
}

// ---- util: toUSVString ----
console.log("usv:", JSON.stringify(toUSVString("a\uD800b")), JSON.stringify(toUSVString("\uDC00")), JSON.stringify(toUSVString("😀x")), JSON.stringify(toUSVString("plain")));
console.log("format still works:", format("%s=%d", "n", 42), format("%j", { a: [1, 2] }));

// ---- url: urlToHttpOptions over the fields @types/node declares ----
function show(u: string): void {
  const o = urlToHttpOptions(new URL(u));
  console.log("opts:", o.protocol, JSON.stringify(o.hostname), JSON.stringify(o.path), o.port, JSON.stringify(o.auth));
}
show("https://u:p@example.com:8080/a/b?c=d#frag");
show("http://[::1]:3000/x");
show("file:///tmp/x");
show("http://example.com/");
try {
  urlToHttpOptions("https://example.com/" as unknown as URL);
} catch (e) {
  console.log("non-object:", (e as Error).message);
}

// once() from the module still works next to the new functions
const ee2 = new EventEmitter();
setTimeout(() => ee2.emit("ready", 1, "two"), 10);
once(ee2, "ready").then((args: unknown[]) => console.log("once:", args.length, args[0], args[1]));
