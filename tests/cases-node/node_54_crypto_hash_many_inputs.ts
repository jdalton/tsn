// Batch digests: the sha256 of each config snippet in a set (with tabs, newlines, quotes, backslashes), then hash the results together once more.
import { createHash } from "crypto";

const rows: string[] = [
  "name\tvalue",
  "path=/tmp/x",
  "quote=\"hi\"",
  "back\\slash",
  "two\nlines",
  "0123456789",
  "",
];

function printable(text: string): string {
  return text.split("\n").join("\\n").split("\t").join("\\t");
}

let joined = "";
for (const row of rows) {
  const sha256 = createHash("sha256").update(row).digest("hex");
  console.log(printable(row) + " (" + row.length + " 字节) " + sha256);
  joined += sha256;
}
console.log("汇总 " + joined.length + " 字符");
console.log("sha256 " + createHash("sha256").update(joined).digest("hex"));
console.log("md5    " + createHash("md5").update(joined).digest("hex"));
console.log("base64 " + createHash("sha1").update(joined).digest("base64"));
