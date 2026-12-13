// Ported from Node v24.21.0 test/parallel/test-stream-pipe-after-end.js (MIT).
import { Readable, Writable } from "node:stream";

class TestReadable extends Readable {
  _ended: boolean;
  constructor() {
    super();
    this._ended = false;
  }

  _read(): void {
    if (this._ended)
      this.emit("error", new Error("_read called twice"));
    this._ended = true;
    this.push(null);
  }
}

class TestWritable extends Writable {
  _written: Buffer[];
  constructor() {
    super();
    this._written = [];
  }

  _write(chunk: any, encoding: BufferEncoding, cb: (error?: Error | null) => void): void {
    this._written.push(chunk);
    cb();
  }
}

// This one should not emit 'end' until we read() from it later.
const ender = new TestReadable();

// What happens when you pipe() a Readable that's already ended?
const piper = new TestReadable();
// pushes EOF null, and length=0, so this will trigger 'end'
piper.read();

setTimeout(function () {
  ender.on("end", () => console.log("ender end"));
  const c = ender.read();
  console.log("read", c === null);

  const w = new TestWritable();
  w.on("finish", () => console.log("finish"));
  piper.pipe(w);
}, 1);
