// Ported from Node v24.21.0 test/parallel/test-stream-objectmode-undefined.js (MIT).
import { Readable, Writable, Transform } from "node:stream";

{
  const stream: Readable = new Readable({
    objectMode: true,
    read: () => {
      stream.push(undefined);
      stream.push(null);
    },
  });

  stream.on("data", (chunk: unknown) => {
    console.log("readable data", chunk === undefined);
  });
}

{
  const stream = new Writable({
    objectMode: true,
    write: (chunk, enc, cb) => {
      console.log("write", chunk === undefined);
    },
  });

  stream.write(undefined);
}

{
  const stream: Transform = new Transform({
    objectMode: true,
    transform: (chunk, enc, cb) => {
      stream.push(chunk);
    },
  });

  stream.on("data", (chunk: unknown) => {
    console.log("transform data", chunk === undefined);
  });

  stream.write(undefined);
}
