// Ported from Node v24.21.0 test/parallel/test-stream-writable-finished-state.js (MIT).
import { Writable } from "node:stream";
import { strictEqual } from "node:assert";

const writable = new Writable();

writable._write = (chunk: any, encoding: BufferEncoding, cb: (error?: Error | null) => void) => {
  // The state finished should start in false.
  strictEqual(writable.writableFinished, false);
  console.log("_write", String(chunk));
  cb();
};

writable.on("finish", () => {
  strictEqual(writable.writableFinished, true);
  console.log("finish");
});

writable.end("testing finished state", () => {
  strictEqual(writable.writableFinished, true);
  console.log("end cb");
});
