// sys-hashbin shape: read a binary file as a Buffer (readFileSync with no encoding) and hash it with createHash().update(buf).
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = mkdtempSync(join(tmpdir(), "tsn-untimed-01-"));
const bytes = new Uint8Array(70000);
for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + 7) & 255;
writeFileSync(join(root, "blob.bin"), bytes);
const path = process.argv[2] ?? join(root, "blob.bin");
for (let i = 0; i < 3; i++) {
  const buf = readFileSync(path);
  const sha = createHash("sha256").update(buf).digest("hex");
  const md5 = createHash("md5").update(buf).digest("hex");
  if (i === 0) console.log(buf.length, sha, md5);
}
rmSync(root, { recursive: true });
