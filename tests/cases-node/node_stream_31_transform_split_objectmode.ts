// Ported from Node v24.21.0 test/parallel/test-stream-transform-split-objectmode.js (MIT).
// (The exit-time checks run from a timer: process.on('exit') is not supported by tsn yet.)
import { Transform } from "node:stream";

const parser = new Transform({
  readableObjectMode: true,
});

console.log(parser.readableObjectMode, parser.writableObjectMode);
console.log(parser.readableHighWaterMark, parser.writableHighWaterMark);

parser._transform = function (chunk: any, enc: BufferEncoding, callback: (error?: Error | null, data?: any) => void) {
  callback(null, { val: chunk[0] });
};

let parsed: { val: number } = { val: 0 };

parser.on("data", function (obj: { val: number }) {
  parsed = obj;
});

parser.end(Buffer.from([42]));

const serializer = new Transform({ writableObjectMode: true });

console.log(serializer.readableObjectMode, serializer.writableObjectMode);
console.log(serializer.readableHighWaterMark, serializer.writableHighWaterMark);

serializer._transform = function (obj: any, _: BufferEncoding, callback: (error?: Error | null, data?: any) => void) {
  callback(null, Buffer.from([(obj as { val: number }).val]));
};

let serialized: Buffer = Buffer.alloc(0);

serializer.on("data", function (chunk: Buffer) {
  serialized = chunk;
});

serializer.write({ val: 42 });

setTimeout(function () {
  console.log("parsed", parsed.val);
  console.log("serialized", serialized[0]);
}, 10);
