// Ported from Node v24.21.0 test/parallel/test-stream-readable-data.js (MIT).
import { Readable } from "node:stream";

const readable = new Readable({
  read() {},
});

function read(): void {}

readable.setEncoding("utf8");
readable.on("readable", read);
readable.removeListener("readable", read);

process.nextTick(function () {
  readable.on("data", (d: string) => console.log("data", d));
  readable.push("hello");
});
