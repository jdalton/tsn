// Ported from Node v24.21.0 test/parallel/test-stream-write-final.js (MIT).
import { Writable } from "node:stream";
import { ok } from "node:assert";

let shutdown = false;

const w = new Writable({
  final(cb) {
    console.log("final", this === w);
    setTimeout(function () {
      shutdown = true;
      cb();
    }, 100);
  },
  write(chunk, e, cb) {
    process.nextTick(cb);
  },
});
w.on("finish", () => {
  ok(shutdown);
  console.log("finish");
});
w.write(Buffer.allocUnsafe(1));
w.end(Buffer.allocUnsafe(0));
