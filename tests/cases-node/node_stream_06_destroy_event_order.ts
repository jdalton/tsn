// Ported from Node v24.21.0 test/parallel/test-stream-destroy-event-order.js (MIT).
import { Readable } from "node:stream";
import { ok } from "node:assert";

const rs = new Readable({
  read() {},
});

let closed = false;
let errored = false;

rs.on("close", () => {
  closed = true;
  ok(errored);
  console.log("close");
});

rs.on("error", (err: Error) => {
  errored = true;
  ok(!closed);
  console.log("error", err.message);
});

rs.destroy(new Error("kaboom"));
