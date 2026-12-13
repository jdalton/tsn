// One frame: 1 byte type + 2 bytes length (big-endian) + content + 1 byte checksum.
import { concat, EMPTY } from "./bytes.ts";

export interface Frame {
  type: number;
  payload: Uint8Array;
}
export class FrameError extends Error {
  offset: number;
  constructor(message: string, offset: number) {
    super(message);
    this.name = "FrameError";
    this.offset = offset;
  }
}
function checksum(data: Uint8Array): number {
  let s = 0;
  for (const b of data) s = (s + b) & 0xff;
  return s;
}
export function encodeFrame(frame: Frame): Uint8Array {
  const head = new Uint8Array(3);
  head[0] = frame.type;
  new DataView(head.buffer).setUint16(1, frame.payload.length);
  const body = concat([head, frame.payload]);
  return concat([body, new Uint8Array([checksum(body)])]);
}
export function decodeFrames(data: Uint8Array): Frame[] {
  const out: Frame[] = [];
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;
  while (pos < data.length) {
    if (pos + 4 > data.length) throw new FrameError("truncated header", pos);
    const len = dv.getUint16(pos + 1);
    const end = pos + 3 + len;
    if (end + 1 > data.length) throw new FrameError("truncated payload", pos);
    if (checksum(data.subarray(pos, end)) !== data[end]) throw new FrameError("bad checksum", pos);
    out.push({ type: data[pos], payload: len > 0 ? data.slice(pos + 3, end) : EMPTY });
    pos = end + 1;
  }
  return out;
}
