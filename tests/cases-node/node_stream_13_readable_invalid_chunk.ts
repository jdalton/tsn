// Ported from Node v24.21.0 test/parallel/test-stream-readable-invalid-chunk.js (MIT).
import * as stream from "node:stream";

function onError(err: Error): void {
  console.log("error", err.name, (err as NodeJS.ErrnoException).code, err.message);
}

function testPushArg(val: unknown): void {
  const readable = new stream.Readable({
    read: () => {},
  });
  readable.on("error", onError);
  readable.push(val);
}

testPushArg([]);
testPushArg({});
testPushArg(0);

function testUnshiftArg(val: unknown): void {
  const readable = new stream.Readable({
    read: () => {},
  });
  readable.on("error", onError);
  readable.unshift(val);
}

testUnshiftArg([]);
testUnshiftArg({});
testUnshiftArg(0);
