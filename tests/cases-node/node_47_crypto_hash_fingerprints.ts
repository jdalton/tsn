// Compute sha256, sha1, md5 digests of several strings: empty string, abc, a config line; check the length and value.
import { createHash } from "crypto";

function fingerprint(algo: string, text: string): string {
  return createHash(algo).update(text).digest("hex");
}

const samples: string[] = ["", "abc", "report = weekly\nentries = 12"];
for (const text of samples) {
  const sha256 = fingerprint("sha256", text);
  const sha1 = fingerprint("sha1", text);
  const md5 = fingerprint("md5", text);
  console.log("输入 [" + text.split("\n").join("|") + "] 长度 " + text.length);
  console.log("  sha256 " + sha256.length + " " + sha256);
  console.log("  sha1   " + sha1.length + " " + sha1);
  console.log("  md5    " + md5.length + " " + md5);
}
console.log(fingerprint("sha256", "abc") === createHash("sha256").update("abc").digest("hex"));
console.log(fingerprint("sha256", "abc") === fingerprint("sha256", "abd"));
// Algorithm-name casing does not affect the result (same as Node)
console.log(fingerprint("SHA256", "abc") === fingerprint("sha256", "abc"), fingerprint("MD5", "abc") === fingerprint("md5", "abc"));
