// Ported from Node v24.21.0 test/parallel/test-stream-writable-needdrain-state.js (MIT).
import { Transform } from "node:stream";
import { strictEqual } from "node:assert";

const transform = new Transform({
  transform: _transform,
  highWaterMark: 1,
});

function _transform(chunk: any, encoding: BufferEncoding, cb: (error?: Error | null, data?: any) => void): void {
  process.nextTick(() => {
    strictEqual(transform.writableNeedDrain, true);
    console.log("transform tick");
    cb();
  });
}

strictEqual(transform.writableNeedDrain, false);

transform.write("asdasd", () => {
  strictEqual(transform.writableNeedDrain, false);
  console.log("write cb");
});

strictEqual(transform.writableNeedDrain, true);
console.log("sync done");
