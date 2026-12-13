// listeners() / rawListeners(): the returned functions can be removed with off, added back, called as (...args).
import { EventEmitter } from "events";

type NodeListener = (...args: any[]) => void;
const e = new EventEmitter();
const log: string[] = [];
const a = (x: number) => { log.push("a" + x); };
const b = (...args: unknown[]) => { log.push("b" + args.length); };
e.on("t", a);
e.on("t", b);
e.once("t", (x: number) => { log.push("once" + x); });
console.log(e.listeners("t").length, e.rawListeners("t").length, e.listeners("none").length);

// Save them, remove all, emit once (no one listens), add them back
const saved = e.listeners("t") as NodeListener[];
for (const l of saved) e.off("t", l);
console.log(e.listenerCount("t"), e.emit("t", 1));
for (const l of saved) e.on("t", l);
e.emit("t", 2);
e.emit("t", 3);
console.log(log.join(" "));

// Call the returned function directly
for (const l of e.listeners("t") as NodeListener[]) l(9, "x");
console.log(log.join(" "));

// The once one from rawListeners: calling it removes itself
const f = new EventEmitter();
f.once("o", (s: string) => { console.log("once got", s); });
const raw = f.rawListeners("o") as NodeListener[];
raw[0]("hi");
console.log(f.listenerCount("o"), f.emit("o", "again"));
