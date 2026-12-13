// File reading and hashing: read a generated text file (~64 MB) as UTF-8 and hash it with SHA-256, SHA-1 and MD5 (node:crypto), 3 times.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const path = process.argv[2] ?? "blob.txt";
for (let i = 0; i < 3; i++) {
  const text = readFileSync(path, "utf8");
  const sha = createHash("sha256").update(text).digest("hex");
  const sha1 = createHash("sha1").update(text).digest("hex");
  const md5 = createHash("md5").update(text).digest("hex");
  if (i === 0) console.log(text.length, sha, sha1, md5);
}
