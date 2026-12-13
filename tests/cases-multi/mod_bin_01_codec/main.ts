// Multi-file: encode several frames, join them into a stream, then decode them back; bad data reports an error with the position.
import { concat, equal, toHex, EMPTY } from "./bytes.ts";
import { encodeFrame, decodeFrames, FrameError } from "./frame.ts";
import type { Frame } from "./frame.ts";

const enc = new TextEncoder();
const dec = new TextDecoder();
const frames: Frame[] = [
  { type: 1, payload: enc.encode("hello") },
  { type: 2, payload: EMPTY },
  { type: 3, payload: new Uint8Array([0, 255, 128]) },
  { type: 1, payload: enc.encode("世界") },
];
const stream = concat(frames.map(encodeFrame));
console.log(stream.length, toHex(stream));
const back = decodeFrames(stream);
console.log(back.length, back.map((f) => f.type).join(","), back.every((f, i) => equal(f.payload, frames[i].payload)));
console.log(dec.decode(back[0].payload), back[1].payload.length, back[1].payload === EMPTY, dec.decode(back[3].payload));
// Embedded in the middle of other data.
const padded = concat([new Uint8Array(3), stream]);
console.log(decodeFrames(padded.subarray(3)).length);
function tryDecode(data: Uint8Array): string {
  try {
    return "ok " + decodeFrames(data).length;
  } catch (e) {
    if (e instanceof FrameError) return e.name + ": " + e.message + " @" + e.offset;
    return "other";
  }
}
console.log(tryDecode(stream.subarray(0, stream.length - 1)));
console.log(tryDecode(stream.subarray(0, 10)));
const corrupt = stream.slice();
corrupt[5] ^= 0xff;
console.log(tryDecode(corrupt), tryDecode(EMPTY), tryDecode(new Uint8Array([9, 0, 0, 9])));
