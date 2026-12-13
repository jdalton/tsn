// Long input: a multi-KB log fed in one go to compute sha256, sha1, md5.
import { createHash } from "crypto";

const lines: string[] = [];
for (let i = 0; i < 150; i++) {
  lines.push("2024-05-01T09:00:00 level=info item=" + i + " ok=" + (i % 3 === 0));
}
const text = lines.join("\n");
console.log("字节数 " + text.length + " 行数 " + lines.length);
console.log("sha256 " + createHash("sha256").update(text).digest("hex"));
console.log("sha1   " + createHash("sha1").update(text).digest("hex"));
console.log("md5    " + createHash("md5").update(text).digest("hex"));
console.log(text.length > 4000);
