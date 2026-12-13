// Ported from Node v24.21.0 test/parallel/test-stream-end-paused.js (MIT).
// Make sure we don't miss the end event for paused 0-length streams
import { Readable } from "node:stream";

const stream = new Readable();
let calledRead = false;
stream._read = function () {
  if (calledRead) console.log("UNEXPECTED second _read");
  calledRead = true;
  this.push(null);
};

stream.on("data", () => console.log("UNEXPECTED data"));
stream.pause();

setTimeout(function () {
  stream.on("end", () => console.log("end"));
  stream.resume();
}, 1);

// (The original checks in process.on('exit'), which tsn does not support yet; a later timer does the same check.)
setTimeout(function () {
  console.log("exit", calledRead);
  console.log("ok");
}, 20);
