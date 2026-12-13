// Ported from Node v24.21.0 test/parallel/test-stream-pipeline.js (MIT): the stream-only blocks (basic, error in the
// middle, destination destroyed, returns the last stream) and stream/promises' pipeline with an async generator source.
import { Readable, Writable, PassThrough, Transform, pipeline } from "node:stream";
import { pipeline as pipelineP } from "node:stream/promises";

{
  let finished = false;
  const processed: string[] = [];
  const expected = ["a", "b", "c"];

  const read = new Readable({
    read() {},
  });

  const write = new Writable({
    write(data, enc, cb) {
      processed.push(String(data));
      cb();
    },
  });

  write.on("finish", () => {
    finished = true;
  });

  for (let i = 0; i < expected.length; i++) {
    read.push(expected[i]);
  }
  read.push(null);

  pipeline(read, write, (err) => {
    console.log("basic", err === undefined || err === null, finished, processed.join(""));
  });
}

{
  const read = new Readable({
    read() {},
  });

  const transform = new Transform({
    transform(data, enc, cb) {
      cb(new Error("kaboom"));
    },
  });

  const write = new Writable({
    write(data, enc, cb) {
      cb();
    },
  });

  read.on("close", () => console.log("read close"));
  transform.on("close", () => console.log("transform close"));
  write.on("close", () => console.log("write close"));

  const dst = pipeline(read, transform, write, (err) => {
    console.log("error", (err as Error).message);
  });

  console.log("returns last", dst === write);

  read.push("hello");
}

{
  const rs = new Readable({ read() {} });
  const ws = new PassThrough();
  pipeline(rs, ws, (err) => {
    console.log("destination destroyed", (err as NodeJS.ErrnoException).code);
  });
  ws.destroy();
}

async function* gen(): AsyncGenerator<Uint8Array> {
  yield Buffer.from("x");
  yield Buffer.from("y");
}

async function promises(): Promise<void> {
  const got: string[] = [];
  const ws = new Writable({
    write(data, enc, cb) {
      got.push(String(data));
      cb();
    },
  });
  await pipelineP(gen(), ws);
  console.log("promise pipeline", got.join(""));
}
promises();
