// Ported from Node v24.21.0 test/parallel/test-stream2-read-sync-stack.js (MIT).
// This tests synchronous read callbacks and verifies that even if they nest
// heavily the process handles it without an error
import { Readable } from "node:stream";

const r = new Readable();
const N = 256 * 1024;

let reads = 0;
r._read = function (n: number) {
  const chunk = reads++ === N ? null : Buffer.allocUnsafe(1);
  r.push(chunk);
};

let readables = 0;
r.on("readable", function onReadable() {
  if (!(r.readableLength % 256)) readables++;
  r.read(N * 2);
});

r.on("end", () => console.log("end", reads, readables));

r.read(0);
