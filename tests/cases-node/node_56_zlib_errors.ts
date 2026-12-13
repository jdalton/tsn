import { deflateRawSync, inflateRawSync } from "node:zlib";

const bad = Buffer.from([1, 2, 3, 4]);
try {
  inflateRawSync(bad);
} catch (e) {
  const d = e as any;
  console.log("bad", (e as Error).name, d.code, (e as Error).message);
}
const c = deflateRawSync(Buffer.from("hello world this is a test"));
try {
  inflateRawSync(c, { maxOutputLength: 5 });
} catch (e) {
  const d = e as any;
  console.log("big", (e as Error).name, d.code, (e as Error).message);
}
