import { crc32, deflateRawSync, gunzipSync, gzipSync, inflateRawSync } from "node:zlib";

const data = Buffer.from("hello world, this is a test of zlib. ".repeat(10));
console.log("crc32", crc32(Buffer.from("123456789")));
const raw = deflateRawSync(data, { level: 1 });
console.log("raw ok", inflateRawSync(raw).equals(data));
const gz = gzipSync(data);
console.log("gz ok", gunzipSync(gz).equals(data));
console.log("gunzip", gunzipSync(gz).toString());
