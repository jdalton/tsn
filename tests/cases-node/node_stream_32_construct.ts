// Ported from Node v24.21.0 test/parallel/test-stream-construct.js (MIT): the first blocks (multiple callback,
// synchronous / asynchronous construct errors, destroy while constructing, writes queued until constructed).
import { Writable, Readable } from "node:stream";

function show(tag: string): (err: Error) => void {
  return (err: Error) => console.log(tag, err.name, (err as NodeJS.ErrnoException).code, err.message);
}

{
  // Multiple callback.
  new Writable({
    construct: (callback) => {
      callback();
      callback();
    },
  }).on("error", show("w multiple"));
}

{
  // Multiple callback.
  new Readable({
    construct: (callback) => {
      callback();
      callback();
    },
  }).on("error", show("r multiple"));
}

{
  // Synchronous error.
  new Writable({
    construct: (callback) => {
      callback(new Error("test"));
    },
  }).on("error", show("w sync"));
}

{
  // Synchronous error.
  new Readable({
    construct: (callback) => {
      callback(new Error("test"));
    },
  }).on("error", show("r sync"));
}

{
  // Asynchronous error.
  new Writable({
    construct: (callback) => {
      process.nextTick(callback, new Error("test"));
    },
  }).on("error", show("w async"));
}

{
  // Asynchronous error.
  new Readable({
    construct: (callback) => {
      process.nextTick(callback, new Error("test"));
    },
  }).on("error", show("r async"));
}

{
  // testDestroy(Readable): destroy while constructing waits for construct
  let constructed = false;
  const s = new Readable({
    construct: (cb) => {
      constructed = true;
      process.nextTick(cb);
    },
  });
  s.on("close", () => {
    console.log("r destroy close", constructed);
  });
  s.destroy();
}

{
  // Writes before construction are buffered and written afterwards, in order.
  let constructed = false;
  const s = new Writable({
    construct: (cb) => {
      setTimeout(() => {
        constructed = true;
        cb();
      }, 5);
    },
    write: (chunk, enc, cb) => {
      console.log("write", String(chunk), constructed);
      cb();
    },
    final: (cb) => {
      console.log("final", constructed);
      cb();
    },
  });
  s.write("a");
  s.write("b");
  s.end("c");
  s.on("finish", () => console.log("w finish"));
}

{
  // Reading starts after construction.
  let constructed = false;
  const r = new Readable({
    construct: (cb) => {
      setTimeout(() => {
        constructed = true;
        cb();
      }, 5);
    },
    read() {
      console.log("read", constructed);
      this.push(null);
    },
  });
  r.on("end", () => console.log("r end"));
  r.resume();
}
