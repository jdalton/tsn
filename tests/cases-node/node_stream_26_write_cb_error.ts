// Ported from Node v24.21.0 test/parallel/test-stream-writable-write-cb-error.js (MIT).
// Ensure callback is always invoked before
// error is emitted. Regardless if error was
// sync or async.
import { Writable } from "node:stream";

{
  let callbackCalled = false;
  // Sync Error
  const writable = new Writable({
    write: (buf, enc, cb) => {
      cb(new Error());
    },
  });
  writable.on("error", () => {
    console.log("error 1, callback called:", callbackCalled);
  });
  writable.write("hi", () => {
    callbackCalled = true;
  });
}

{
  let callbackCalled = false;
  // Async Error
  const writable = new Writable({
    write: (buf, enc, cb) => {
      process.nextTick(cb, new Error());
    },
  });
  writable.on("error", () => {
    console.log("error 2, callback called:", callbackCalled);
  });
  writable.write("hi", () => {
    callbackCalled = true;
  });
}

{
  // Sync Error
  const writable = new Writable({
    write: (buf, enc, cb) => {
      cb(new Error());
    },
  });

  writable.on("error", () => console.log("error 3"));

  let cnt = 0;
  // Ensure we don't live lock on sync error
  while (writable.write("a"))
    cnt++;

  console.log("cnt", cnt);
}
