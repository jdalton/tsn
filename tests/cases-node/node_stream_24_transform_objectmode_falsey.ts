// Ported from Node v24.21.0 test/parallel/test-stream-transform-objectmode-falsey-value.js (MIT).
import { PassThrough } from "node:stream";

const src = new PassThrough({ objectMode: true });
const tx = new PassThrough({ objectMode: true });
const dest = new PassThrough({ objectMode: true });

const expect = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const results: number[] = [];

dest.on("data", function (x: number) {
  results.push(x);
});

src.pipe(tx).pipe(dest);

let i = -1;
let ticks = 0;
const int = setInterval(function () {
  ticks++;
  if (results.length === expect.length) {
    src.end();
    clearInterval(int);
    console.log("results", results.join(","), results.join(",") === expect.join(","), "ticks", ticks);
  } else {
    src.write(i++);
  }
}, 1);
