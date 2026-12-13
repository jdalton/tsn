// Binary file hashing: read a generated binary file (~64 MB) as a Buffer and hash it with SHA-256 and MD5 (node:crypto), 4 times.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const path = process.argv[2] ?? "blob.bin";
for (let i = 0; i < 4; i++) {
  const buf = readFileSync(path);
  const sha = createHash("sha256").update(buf).digest("hex");
  const md5 = createHash("md5").update(buf).digest("hex");
  if (i === 0) console.log(buf.length, sha, md5);
}
