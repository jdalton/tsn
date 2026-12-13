// eventNames() of streams follows Node's pre-created event slots (Readable: close, error, data, end, readable; Writable: close, error,
// prefinish, finish, drain; Duplex: both) and "shape mode" (a slot emptied by removeListener keeps its place). From Node's
// test-stream-event-names. Plain EventEmitters keep insertion order and delete emptied keys.
import { Readable, Writable, Duplex } from "node:stream";
import { EventEmitter } from "node:events";

const noop = () => {};
const r = new Readable();
console.log(r.eventNames().length);
r.on("foo", noop);
r.on("data", noop);
r.on("error", noop);
console.log(r.eventNames().join(","));

const w = new Writable();
w.on("foo", noop);
w.on("drain", noop);
w.on("prefinish", noop);
console.log(w.eventNames().join(","));

const d = new Duplex();
d.on("foo", noop);
d.on("finish", noop);
console.log(d.eventNames().join(","));

// shape mode: "bar" is emptied and re-added, it keeps its place before "baz"
const r2 = new Readable();
r2.on("bar", noop);
r2.on("baz", noop);
r2.removeListener("bar", noop);
console.log(r2.eventNames().join(","));
r2.on("bar", noop);
console.log(r2.eventNames().join(","));

const e = new EventEmitter();
e.on("bar", noop);
e.on("baz", noop);
e.removeListener("bar", noop);
e.on("bar", noop);
console.log(e.eventNames().join(","));
