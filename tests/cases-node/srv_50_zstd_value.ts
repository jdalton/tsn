// sessionTranscriptReader.ts `transcriptZstd`). tsn links no zstd library: a call reports TsnUnsupportedError through the callback,
// so this case only checks the value side.
import * as zlib from "node:zlib";

export const transcriptZstd: { decompress: typeof zlib.zstdDecompress | undefined } = {
  decompress: typeof zlib.zstdDecompress === "function" ? zlib.zstdDecompress : undefined,
};
console.log(typeof transcriptZstd.decompress);
const d = transcriptZstd.decompress;
if (!d) console.log("no zstd");
else console.log("has zstd");
// the call compiles (it is not run here: Node would decompress)
if (d && process.argv.length > 99) {
  d(Buffer.alloc(1), { maxOutputLength: 5 }, (error, result) => {
    console.log((error as NodeJS.ErrnoException | null)?.code, result.length);
  });
}
