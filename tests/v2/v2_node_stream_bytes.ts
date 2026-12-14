import consumers from "node:stream/consumers";
// @ts-ignore Node 24.14 added bytes after the bundled @types/node 22 declarations.
import { bytes } from "node:stream/consumers";
import { Readable } from "node:stream";
const api = consumers as typeof consumers & {
  bytes(stream: Parameters<typeof consumers.arrayBuffer>[0]): Promise<Uint8Array>;
};
console.log("identity", api.bytes === bytes);
const data = new Uint8Array([0, 1, 200, 255]);
const result = await bytes(Readable.from([data.subarray(1, 3), "é", Buffer.from([0, 255])]));
data[1] = 9;
console.log("result", result instanceof Uint8Array, Buffer.isBuffer(result), result.length, result.join(","));
console.log("empty", (await api.bytes(Readable.from([]))).length);
const marker = new Error("stream");
async function* failed() { yield "prefix"; throw marker; }
try { await bytes(failed()); } catch (e) { console.log("reject", e === marker); }
