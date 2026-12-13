// Ported from Node v24.21.0 test/parallel/test-stream-writable-null.js (MIT).
import * as stream from "node:stream";

class MyWritable extends stream.Writable {
  constructor(objectMode: boolean) {
    super({ autoDestroy: false, objectMode });
  }
  _write(chunk: any, encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    if (chunk === null) console.log("UNEXPECTED null chunk");
    callback();
  }
}

function code(e: unknown): string | undefined {
  return (e as NodeJS.ErrnoException).code;
}

{
  const m = new MyWritable(true);
  m.on("error", () => console.log("UNEXPECTED error 1"));
  try {
    m.write(null);
    console.log("UNEXPECTED no throw 1");
  } catch (e) {
    console.log("threw", code(e));
  }
}

{
  const m = new MyWritable(false);
  m.on("error", () => console.log("UNEXPECTED error 2"));
  try {
    m.write(false);
    console.log("UNEXPECTED no throw 2");
  } catch (e) {
    console.log("threw", code(e), (e as Error).message);
  }
}

{ // Should not throw.
  const m = new MyWritable(true);
  m.write(false, (err) => console.log("write cb 3", err === undefined || err === null));
}

{ // Should not throw.
  const m = new MyWritable(true).on("error", () => console.log("UNEXPECTED error 4"));
  (m as stream.Writable).write(false, (err) => console.log("write cb 4", err === undefined || err === null));
}
