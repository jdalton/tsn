// Testing events: adding/removing listeners during emit (this round follows the list from the start), emitting again inside once, the order of event names.
import { EventEmitter } from "node:events";

const g = new EventEmitter();
const out: string[] = [];
const h2 = () => {
  out.push("h2");
};
g.on("t", () => {
  out.push("h1");
  g.off("t", h2);
  g.on("t", () => out.push("h3"));
});
g.on("t", h2);
g.emit("t");
out.push("|");
g.emit("t");
console.log(out.join(" "), g.listenerCount("t"));

const r = new EventEmitter();
let depth = 0;
r.once("again", () => {
  depth++;
  console.log("once body", depth, r.listenerCount("again"));
  r.emit("again");
});
r.on("again", () => console.log("plain", depth));
r.emit("again");

const n = new EventEmitter();
n.on("b", () => {});
n.on("10", () => {});
n.on("a", () => {});
n.once("b", () => {});
n.on("2", () => {});
console.log(n.eventNames().join(","), n.listenerCount("b"));
n.removeAllListeners("b");
n.on("b", () => {});
console.log(n.eventNames().join(","));
console.log(n.getMaxListeners(), n.setMaxListeners(20).getMaxListeners());
try {
  n.setMaxListeners(-1);
} catch (err) {
  console.log(err instanceof RangeError, (err as Error).message);
}
