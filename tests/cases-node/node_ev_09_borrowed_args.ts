// After emit's arguments are placed on the call-site stack (without allocating), the semantics must not change:
// A listener written as (...args) keeps the array and mutates it; adding/removing listeners during emit; once; emitting different events in a row (table lookup cache); side effects in arguments.
import { EventEmitter } from "events";

const e = new EventEmitter();
const kept: unknown[][] = [];
e.on("keep", (...args: unknown[]) => {
  kept.push(args);
  args.push("added");
});
function fire(n: number): void {
  e.emit("keep", n, "x" + n);
}
fire(1);
fire(2);
e.emit("keep");
for (const k of kept) console.log(JSON.stringify(k));

// Removing later ones and adding new ones during emit: this round still follows the list from the start
const f = new EventEmitter();
const log: string[] = [];
const b = (x: number) => { log.push("b" + x); };
f.on("t", (x: number) => {
  log.push("a" + x);
  f.off("t", b);
  f.on("t", (y: number) => { log.push("c" + y); });
});
f.on("t", b);
f.emit("t", 1);
f.emit("t", 2);
console.log(log.join(" "));
console.log(f.listenerCount("t"));

// once emits the same event again during emit
const g = new EventEmitter();
let depth = 0;
g.once("o", (x: number) => {
  depth++;
  console.log("once", x, depth);
  g.emit("o", x + 1);
});
g.on("o", (x: number) => { console.log("on", x); });
g.emit("o", 10);
g.emit("o", 20);

// Alternately emit different events, remove all midway and add back
const h = new EventEmitter();
let s = 0;
const inc = (n: number) => { s += n; };
h.on("p", inc);
h.on("q", (n: number) => { s -= n; });
for (let i = 0; i < 5; i++) {
  h.emit("p", i);
  h.emit("q", 1);
  if (i === 2) h.removeAllListeners("p");
  if (i === 3) h.on("p", inc);
}
console.log(s, h.emit("p", 100), h.emit("nobody", 1), s);

// Side effects in arguments
let counter = 0;
function next(): number { return ++counter; }
const k = new EventEmitter();
k.on("z", (a: number, b2: number, c: string) => { console.log(a, b2, c); });
k.emit("z", next(), next(), "c" + next());
k.emit("z", counter, next(), "end");
