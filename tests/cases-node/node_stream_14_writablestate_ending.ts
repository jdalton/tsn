// Ported from Node v24.21.0 test/parallel/test-stream-writableState-ending.js (MIT).
import * as stream from "node:stream";
function eq(a: unknown, b: unknown): void {
  if (a !== b) console.log("FAIL", String(a), "!==", String(b));
}


const writable = new stream.Writable();

function testStates(ending: boolean, finished: boolean, ended: boolean): void {
  const s = (writable as any)._writableState;
  eq(s.ending, ending);
  eq(s.finished, finished);
  eq(s.ended, ended);
  console.log("states", ending, finished, ended);
}

writable._write = (chunk: any, encoding: BufferEncoding, cb: (error?: Error | null) => void) => {
  // Ending, finished, ended start in false.
  testStates(false, false, false);
  cb();
};

writable.on("finish", () => {
  // Ending, finished, ended = true.
  testStates(true, true, true);
});

const result = writable.end("testing function end()", () => {
  // Ending, finished, ended = true.
  testStates(true, true, true);
});

// End returns the writable instance
eq(result, writable);

// Ending, ended = true.
// finished = false.
testStates(true, false, true);
