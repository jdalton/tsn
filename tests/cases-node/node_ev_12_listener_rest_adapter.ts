// A listener with a leading parameter and a ...rest (not exactly (...args: unknown[]) => void) goes through the listener adapter, which
// packs the remaining emit arguments into the rest array (its C used to pass a TsnDyn * where a char * is expected: rejected by gcc 14).
import { EventEmitter } from "node:events";

const e = new EventEmitter();
e.on("x", (first: unknown, ...rest: unknown[]) => {
  console.log("first", String(first), "rest", rest.length, rest.map((x) => String(x)).join(","));
});
e.emit("x", 1, 2, 3);
e.emit("x", "only");
e.emit("x");
