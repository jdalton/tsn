// Ported from Node v24.21.0 test/parallel/test-stream-events-prepend.js (MIT).
// (The original sets this.prependListener = undefined to exercise legacy.js's fallback; tsn's EventEmitter always has it.)
import * as stream from "node:stream";

class W extends stream.Writable {
  constructor() {
    super();
  }

  _write(chunk: any, end: BufferEncoding, cb: (error?: Error | null) => void): void {
    cb();
  }
}

class R extends stream.Readable {
  _read(): void {
    this.push(null);
  }
}

const w = new W();
w.on("pipe", () => console.log("pipe"));
w.on("finish", () => console.log("finish"));

const r = new R();
r.pipe(w);
