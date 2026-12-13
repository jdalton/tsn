// 期望运行时报错：TsnUnsupportedError
// tsn-types: node
// zlib.zstdDecompress: no zstd library is linked; the call reports TsnUnsupportedError through its callback (later, like Node's
// asynchronous decompression), so the program's own error path runs.
import * as zlib from "node:zlib";

console.log("before");
zlib.zstdDecompress(Buffer.from([1, 2, 3]), { maxOutputLength: 10 }, (error, result) => {
  console.log("callback", error instanceof Error, result.length);
  console.error(error?.name, error?.message);
});
console.log("after");
