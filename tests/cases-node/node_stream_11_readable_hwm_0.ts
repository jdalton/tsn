// Ported from Node v24.21.0 test/parallel/test-stream-readable-hwm-0.js (MIT).
// This test ensures that Readable stream will call _read() for streams
// with highWaterMark === 0 upon .read(0) instead of just trying to
// emit 'readable' event.
import { Readable } from "node:stream";
function eq(a: unknown, b: unknown): void {
  if (a !== b) console.log("FAIL", String(a), "!==", String(b));
}


const r = new Readable({
  // Must be called only once upon setting 'readable' listener
  read() { console.log("read"); },
  highWaterMark: 0,
});

let pushedNull = false;
// This will trigger read(0) but must only be called after push(null)
// because the we haven't pushed any data
r.on("readable", () => {
  eq(r.read(), null);
  eq(pushedNull, true);
  console.log("readable");
});
r.on("end", () => console.log("end"));
process.nextTick(() => {
  eq(r.read(), null);
  pushedNull = true;
  r.push(null);
});
