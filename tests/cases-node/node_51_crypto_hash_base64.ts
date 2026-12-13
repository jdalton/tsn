// digest("base64"): put the digest in an HTTP header; base64 is shorter than hex and pads = at the end according to the byte count.
import { createHash } from "crypto";

const body = "{\"id\":42,\"ok\":true}";
const hex = createHash("sha256").update(body).digest("hex");
const b64 = createHash("sha256").update(body).digest("base64");
console.log("内容 " + body.length + " 字节");
console.log("hex    " + hex.length + " " + hex);
console.log("base64 " + b64.length + " " + b64);
console.log(b64.length === 44, b64.endsWith("="), !b64.endsWith("=="));
// md5 is 16 bytes (two = at the end); sha1 and sha256 are 20 and 32 bytes (one =)
const md5 = createHash("md5").update("abc").digest("base64");
const sha1 = createHash("sha1").update("abc").digest("base64");
console.log("md5    " + md5.length + " " + md5 + " " + md5.endsWith("=="));
console.log("sha1   " + sha1.length + " " + sha1 + " " + sha1.endsWith("=="));
// The empty string also has a digest and a base64 form
const empty = createHash("sha256").update("").digest("base64");
console.log("empty  " + empty.length + " " + empty);
