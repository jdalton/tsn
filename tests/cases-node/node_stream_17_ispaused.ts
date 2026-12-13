// Ported from Node v24.21.0 test/parallel/test-stream-ispaused.js (MIT).
import * as stream from "node:stream";

const readable = new stream.Readable();

// _read is a noop, here.
readable._read = () => {};

// Default state of a stream is not "paused"
console.log(readable.isPaused());

// Make the stream start flowing...
readable.on("data", () => {});

// still not paused.
console.log(readable.isPaused());

readable.pause();
console.log(readable.isPaused());
readable.resume();
console.log(readable.isPaused());
