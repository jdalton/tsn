// Ported from Node v24.21.0 test/parallel/test-stream-transform-callback-twice.js (MIT).
import { Transform } from "node:stream";

const stream = new Transform({
  transform(chunk, enc, cb) { cb(); cb(); },
});

stream.on("error", (err: Error) => {
  console.log("error", err.name, err.message, (err as NodeJS.ErrnoException).code);
});

stream.write("foo");
