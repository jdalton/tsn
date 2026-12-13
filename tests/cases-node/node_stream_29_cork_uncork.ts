// Ported from Node v24.21.0 test/parallel/test-stream3-cork-uncork.js (MIT). setImmediate -> setTimeout(…, 0).
// Test the buffering behavior of Writable streams.
//
// The call to cork() triggers storing chunks which are flushed
// on calling uncork() in the same tick.
import { Writable } from "node:stream";

const expectedChunks = ["please", "buffer", "me", "kindly"];
const inputChunks = expectedChunks.slice(0);
let seenChunks: Buffer[] = [];
let seenEnd = false;

const w = new Writable();
// Let's arrange to store the chunks.
w._write = function (chunk: any, encoding: BufferEncoding, cb: (error?: Error | null) => void) {
  // Default encoding given none was specified.
  if ((encoding as string) !== "buffer") console.log("FAIL encoding", encoding);

  seenChunks.push(chunk);
  cb();
};
// Let's record the stream end event.
w.on("finish", () => {
  seenEnd = true;
});

function writeChunks(remainingChunks: string[], callback: () => void): void {
  const writeChunk = remainingChunks.shift();
  let writeState: boolean;

  if (writeChunk) {
    setTimeout(() => {
      writeState = w.write(writeChunk);
      // We were not told to stop writing.
      console.log("write", writeChunk, writeState);

      writeChunks(remainingChunks, callback);
    }, 0);
  } else {
    callback();
  }
}

// Do an initial write.
w.write("stuff");
// The write was immediate.
console.log("seen after first write", seenChunks.length);
// Reset the chunks seen so far.
seenChunks = [];

// Trigger stream buffering.
w.cork();

// Write the bufferedChunks.
writeChunks(inputChunks, () => {
  // Should not have seen anything yet.
  console.log("seen before uncork", seenChunks.length);

  // Trigger writing out the buffer.
  w.uncork();

  // Buffered bytes should be seen in current tick.
  console.log("seen after uncork", seenChunks.length);

  // Did the chunks match.
  for (let i = 0, l = expectedChunks.length; i < l; i++) {
    const seen = seenChunks[i];
    const expected = Buffer.from(expectedChunks[i]);
    console.log("chunk", i, seen.equals(expected));
  }

  setTimeout(() => {
    // The stream should not have been ended.
    console.log("ended", seenEnd);
  }, 0);
});
