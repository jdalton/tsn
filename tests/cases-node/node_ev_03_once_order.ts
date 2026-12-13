// Testing events: the order of once, prependListener, prependOnceListener; registering the same function several times; off removes the last registered one.
import { EventEmitter } from "node:events";

const e = new EventEmitter();
const log: string[] = [];
const f = () => {
  log.push("f");
};
e.on("x", () => log.push("a"));
e.once("x", () => log.push("once"));
e.prependListener("x", () => log.push("first"));
e.prependOnceListener("x", () => log.push("first-once"));
e.addListener("x", () => log.push("z"));
console.log(e.emit("x"), log.join(","), e.listenerCount("x"));
log.length = 0;
console.log(e.emit("x"), log.join(","), e.listenerCount("x"));

e.removeAllListeners("x");
e.on("x", f);
e.once("x", f);
e.on("x", f);
console.log(e.listenerCount("x"), e.listenerCount("x", f), e.listenerCount("x", () => {}));
e.off("x", f);
log.length = 0;
e.emit("x");
console.log(log.join(","), e.listenerCount("x"));
e.removeListener("x", f);
log.length = 0;
console.log(e.emit("x"), log.length, e.listenerCount("x"));
e.off("x", f).off("nothing", f);
console.log(e.eventNames().length);

// Each evaluation yields a different function: can't remove someone else's
function make(tag: string): () => void {
  return () => {
    log.push(tag);
  };
}
function plain(): () => void {
  return () => {
    log.push("plain");
  };
}
const m1 = make("m1");
e.on("y", m1);
e.on("y", make("m2"));
e.off("y", make("m1"));
e.on("y", plain());
e.off("y", plain());
log.length = 0;
e.emit("y");
console.log(log.join(","), e.listenerCount("y"));
e.off("y", m1);
log.length = 0;
e.emit("y");
console.log(log.join(","));
