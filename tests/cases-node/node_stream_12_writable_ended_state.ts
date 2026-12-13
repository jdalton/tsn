// Ported from Node v24.21.0 test/parallel/test-stream-writable-ended-state.js (MIT).
import { Writable } from "node:stream";
function eq(a: unknown, b: unknown): void {
  if (a !== b) console.log("FAIL", String(a), "!==", String(b));
}


const writable = new Writable();
const ws = (): any => (writable as any)._writableState;

writable._write = (chunk: any, encoding: BufferEncoding, cb: (error?: Error | null) => void) => {
  eq(ws().ended, false);
  eq(ws().writable, undefined);
  eq(writable.writableEnded, false);
  console.log("_write");
  cb();
};

eq(ws().ended, false);
eq(ws().writable, undefined);
eq(writable.writable, true);
eq(writable.writableEnded, false);

writable.end("testing ended state", () => {
  eq(ws().ended, true);
  eq(ws().writable, undefined);
  eq(writable.writable, false);
  eq(writable.writableEnded, true);
  console.log("end cb");
});

eq(ws().ended, true);
eq(ws().writable, undefined);
eq(writable.writable, false);
eq(writable.writableEnded, true);
console.log("sync done");
