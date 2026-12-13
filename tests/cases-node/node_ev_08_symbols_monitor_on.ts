// events: symbol as event name, errorMonitor (called before "error" listeners, doesn't count as handled), events.on iterating events with for await.
import { EventEmitter, errorMonitor, on } from "node:events";

const e = new EventEmitter();
const tag = Symbol("tag");
e.on(tag, (x: number) => console.log("sym listener", x));
e.on("a", () => {});
e.once(tag, (x: number) => console.log("sym once", x));
console.log(e.emit(tag, 1), e.emit(tag, 2), e.listenerCount(tag), e.eventNames().map((x) => String(x)).join(","));
e.on(errorMonitor, (err: Error) => console.log("monitor saw", err.message));
e.on("error", (err: Error) => console.log("handled", err.message));
e.emit("error", new Error("boom"));
console.log(EventEmitter.errorMonitor === errorMonitor, e.listenerCount(errorMonitor));
e.removeAllListeners("error");
try {
  e.emit("error", new Error("unhandled one"));
} catch (err) {
  console.log("thrown", (err as Error).message);
}
e.off(tag, () => {});
e.removeAllListeners(tag);
console.log(e.listenerCount(tag), e.eventNames().map((x) => String(x)).join(","));

async function main(): Promise<void> {
  const ee = new EventEmitter();
  const it = on(ee, "tick");
  ee.emit("tick", 0, "early");
  setTimeout(() => {
    ee.emit("tick", 1, "a");
    ee.emit("tick", 2, "b");
    setTimeout(() => ee.emit("tick", 3, "c"), 5);
  }, 5);
  for await (const [n, s] of it) {
    console.log("tick", n, s);
    if (n === 3) break;
  }
  console.log("after loop", ee.listenerCount("tick"), ee.listenerCount("error"));
  const bad = new EventEmitter();
  setTimeout(() => bad.emit("error", new Error("iter failed")), 5);
  try {
    for await (const ev of on(bad, "x")) console.log(ev.length);
  } catch (err) {
    console.log("caught", (err as Error).message, bad.listenerCount("x"));
  }
}
main();
