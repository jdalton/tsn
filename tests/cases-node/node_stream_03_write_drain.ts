// Ported from Node v24.21.0 test/parallel/test-stream-write-drain.js (MIT).
// Don't emit 'drain' if ended
import { Writable } from "node:stream";

const w = new Writable({
  write(data, enc, cb) {
    process.nextTick(cb);
  },
  highWaterMark: 1,
});

w.on("drain", () => console.log("UNEXPECTED drain"));
w.on("finish", () => console.log("finish"));
w.write("asd");
w.end();
