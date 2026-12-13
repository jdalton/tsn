// node:stream/web — the WHATWG streams (implemented in internal/webstreams.ts).
import {
  ReadableStream, ReadableStreamDefaultReader, ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController,
  ReadableStreamDefaultController, TransformStream, TransformStreamDefaultController, WritableStream, WritableStreamDefaultWriter,
  WritableStreamDefaultController, ByteLengthQueuingStrategy, CountQueuingStrategy, TextEncoderStream, TextDecoderStream,
  CompressionStream, DecompressionStream,
} from "../internal/webstreams.ts";
import { blobStreamInstalled } from "../internal/blob_stream.ts";
import { defineGlobal } from "../internal/globals.ts";
blobStreamInstalled();   // Blob.prototype.stream works wherever web streams are loaded (internal/blob_stream.ts)
export {
  ReadableStream, ReadableStreamDefaultReader, ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController,
  ReadableStreamDefaultController, TransformStream, TransformStreamDefaultController, WritableStream, WritableStreamDefaultWriter,
  WritableStreamDefaultController, ByteLengthQueuingStrategy, CountQueuingStrategy, TextEncoderStream, TextDecoderStream,
  CompressionStream, DecompressionStream,
};
export default {
  ReadableStream, ReadableStreamDefaultReader, ReadableStreamBYOBReader, ReadableStreamBYOBRequest, ReadableByteStreamController,
  ReadableStreamDefaultController, TransformStream, TransformStreamDefaultController, WritableStream, WritableStreamDefaultWriter,
  WritableStreamDefaultController, ByteLengthQueuingStrategy, CountQueuingStrategy, TextEncoderStream, TextDecoderStream,
  CompressionStream, DecompressionStream,
};
// the globals this module implements (nodelib::GLOBALS) on the global object
for (const [k, v] of [["ReadableStream", ReadableStream], ["ReadableStreamDefaultReader", ReadableStreamDefaultReader],
  ["ReadableStreamBYOBReader", ReadableStreamBYOBReader], ["ReadableStreamBYOBRequest", ReadableStreamBYOBRequest],
  ["ReadableByteStreamController", ReadableByteStreamController], ["ReadableStreamDefaultController", ReadableStreamDefaultController],
  ["TransformStream", TransformStream], ["TransformStreamDefaultController", TransformStreamDefaultController],
  ["WritableStream", WritableStream], ["WritableStreamDefaultWriter", WritableStreamDefaultWriter],
  ["WritableStreamDefaultController", WritableStreamDefaultController], ["ByteLengthQueuingStrategy", ByteLengthQueuingStrategy],
  ["CountQueuingStrategy", CountQueuingStrategy], ["TextEncoderStream", TextEncoderStream], ["TextDecoderStream", TextDecoderStream],
  ["CompressionStream", CompressionStream], ["DecompressionStream", DecompressionStream]] as [string, unknown][]) defineGlobal(k, v);
