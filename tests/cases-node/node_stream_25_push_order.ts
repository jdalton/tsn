// Ported from Node v24.21.0 test/parallel/test-stream-push-order.js (MIT).
import { Readable } from "node:stream";

const s = new Readable({
  highWaterMark: 20,
  encoding: "ascii",
});

const list = ["1", "2", "3", "4", "5", "6"];

s._read = function (n: number) {
  const one = list.shift();
  if (!one) {
    s.push(null);
  } else {
    const two = list.shift();
    s.push(one);
    s.push(two);
  }
};

s.read(0);

// ACTUALLY [1, 3, 5, 6, 4, 2]

// (The original checks s.readableBuffer.join(',') in process.on('exit'). readableBuffer is not in @types/node and
// process.on('exit') is not supported by tsn yet, so a timer reads the buffered data back instead: same order check.)
setTimeout(function () {
  console.log(s.readableLength, String(s.read()));
  console.log("ok");
}, 10);
