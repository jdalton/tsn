import { promisify } from "node:util";
import { gunzipSync, gzip } from "node:zlib";

async function main(): Promise<void> {
  const gz = await promisify(gzip)(Buffer.from("hello gzip"));
  console.log("roundtrip", gunzipSync(gz).toString());
  console.log("hex", gz.subarray(0, 8).toString("hex"));
}

void main();
