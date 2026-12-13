// Ported from Node v24.21.0 test/parallel/test-stream-transform-flush-data.js (MIT).
import { Transform } from "node:stream";
import { strictEqual } from "node:assert";

const expected = "asdf";

function _transform(d: any, e: BufferEncoding, n: (error?: Error | null, data?: any) => void): void {
  n();
}

function _flush(n: (error?: Error | null, data?: any) => void): void {
  n(null, expected);
}

const t = new Transform({
  transform: _transform,
  flush: _flush,
});

t.end(Buffer.from("blerg"));
t.on("data", (data: Buffer) => {
  strictEqual(data.toString(), expected);
  console.log("data", data.toString());
});
