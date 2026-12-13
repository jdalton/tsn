// Ported from Node v24.21.0 test/parallel/test-stream-unshift-empty-chunk.js (MIT). setImmediate -> setTimeout(…, 0).
// This test verifies that stream.unshift(Buffer.alloc(0)) or
// stream.unshift('') does not set state.reading=false.
import { Readable } from "node:stream";

const r = new Readable();
let nChunks = 10;
const chunk = Buffer.alloc(10, "x");

r._read = function (n: number) {
  setTimeout(() => {
    r.push(--nChunks === 0 ? null : chunk);
  }, 0);
};

let readAll = false;
const seen: string[] = [];
r.on("readable", () => {
  let chunk: Buffer | null;
  while ((chunk = r.read()) !== null) {
    seen.push(chunk.toString());
    // Simulate only reading a certain amount of the data,
    // and then putting the rest of the chunk back into the
    // stream, like a parser might do.  We just fill it with
    // 'y' so that it's easy to see which bits were touched,
    // and which were not.
    const putBack = Buffer.alloc(readAll ? 0 : 5, "y");
    readAll = !readAll;
    r.unshift(putBack);
  }
});

r.on("end", () => {
  console.log(seen.join(" "));
  console.log("ok");
});
