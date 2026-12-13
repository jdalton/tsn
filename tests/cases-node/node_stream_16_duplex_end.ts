// Ported from Node v24.21.0 test/parallel/test-stream-duplex-end.js (MIT).
import { Duplex } from "node:stream";
import { strictEqual } from "node:assert";

{
  const stream = new Duplex({
    read() {},
  });
  strictEqual(stream.allowHalfOpen, true);
  stream.on("finish", () => console.log("UNEXPECTED finish 1"));
  strictEqual(stream.listenerCount("end"), 0);
  stream.resume();
  stream.push(null);
}

{
  const stream = new Duplex({
    read() {},
    allowHalfOpen: false,
  });
  strictEqual(stream.allowHalfOpen, false);
  stream.on("finish", () => console.log("finish 2"));
  strictEqual(stream.listenerCount("end"), 0);
  stream.resume();
  stream.push(null);
}

// (The third block of the original sets stream._writableState.ended = true directly; tsn cannot assign to internal
// state through `any`, so it is left out.)
setTimeout(() => console.log("done"), 10);
