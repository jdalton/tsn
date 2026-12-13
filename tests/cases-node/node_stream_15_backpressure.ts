// Ported from Node v24.21.0 test/parallel/test-stream-backpressure.js (MIT). setImmediate -> setTimeout(cb, 0).
import * as stream from "node:stream";
import { ok } from "node:assert";

let pushes = 0;
let reads = 0;
let writes = 0;
const total = 65500 + 40 * 1024;
const rs = new stream.Readable({
  read() {
    reads++;
    if (pushes++ === 10) {
      this.push(null);
      return;
    }

    const length = this.readableLength;

    // We are at most doing two full runs of _reads
    // before stopping, because Readable is greedy
    // to keep its buffer full
    ok(length <= total);

    this.push(Buffer.alloc(65500));
    for (let i = 0; i < 40; i++) {
      this.push(Buffer.alloc(1024));
    }

    // We will be over highWaterMark at this point
    // but a new call to _read is scheduled anyway.
  },
});

const ws = new stream.Writable({
  write(data, enc, cb) {
    writes++;
    setTimeout(cb, 0);
  },
});
ws.on("finish", () => console.log("reads", reads, "writes", writes));

rs.pipe(ws);
