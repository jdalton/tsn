// writable.end(cb) takes the function as the callback (Node checks typeof chunk === "function"); it used to be taken as the chunk
// (the end(chunk?: unknown, ...) shape was tried first) and threw ERR_INVALID_ARG_TYPE. From Node's test-stream-writable-end-multiple.
import { Writable, Duplex } from "node:stream";

const w = new Writable({
  write(chunk, enc, cb) {
    setTimeout(() => cb(), 10);
  },
});
w.end("x", () => console.log("writable cb1"));
w.end(() => console.log("writable cb2"));
w.on("finish", () => console.log("writable finish"));

const d = new Duplex({
  read() {},
  write(chunk, enc, cb) {
    cb();
  },
});
d.end(() => console.log("duplex cb"));
d.on("finish", () => console.log("duplex finish"));
