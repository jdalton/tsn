// Ported from Node v24.21.0 test/parallel/test-stream-passthrough-drain.js (MIT). common.mustCall() -> a log line.
import { PassThrough } from "node:stream";
import { strictEqual } from "node:assert";

const pt = new PassThrough({ highWaterMark: 0 });
pt.on("drain", () => console.log("drain"));
strictEqual(pt.write("hello1"), false);
pt.read();
pt.read();
console.log("sync done");
