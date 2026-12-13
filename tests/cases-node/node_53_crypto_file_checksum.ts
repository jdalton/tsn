// A small checksum-manifest tool: compute sha256, sha1, md5 over several files in chunks, verify after changing content, and check the error from a repeated digest.
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = mkdtempSync(join(tmpdir(), "tsn-crypto-53-"));
const docs: string[] = ["alpha=1\nbeta=2\n", "gamma=3\n", ""];
for (let i = 0; i < docs.length; i++) {
  writeFileSync(join(root, "part" + i + ".txt"), docs[i]);
}

// Read the file and feed the hash in 16-byte chunks
function fileHash(algo: string, path: string): string {
  const h = createHash(algo);
  const text = readFileSync(path, "utf8");
  let i = 0;
  while (i < text.length) {
    h.update(text.slice(i, i + 16));
    i += 16;
  }
  return h.digest("hex");
}

for (const name of readdirSync(root)) {
  const path = join(root, name);
  const size = readFileSync(path, "utf8").length;
  console.log(name + " " + size + " 字节");
  console.log("  md5    " + fileHash("md5", path));
  console.log("  sha1   " + fileHash("sha1", path));
  console.log("  sha256 " + fileHash("sha256", path));
}

// Changing content changes the digest; unchanged ones stay the same
const target = join(root, "part1.txt");
const before = fileHash("sha256", target);
const untouched = fileHash("sha256", join(root, "part0.txt"));
writeFileSync(target, "gamma=3\ndelta=4\n");
console.log(before !== fileHash("sha256", target), untouched === fileHash("sha256", join(root, "part0.txt")));

// digest followed by digest or update errors, same as Node
const h = createHash("sha256");
h.update("done");
h.digest("hex");
let afterDigest = "";
try {
  h.update("more");
} catch (e) {
  if (e instanceof Error) afterDigest = e.name + ": " + e.message;
}
console.log(afterDigest);
rmSync(root, { recursive: true });
console.log("清理完 " + !existsSync(root));
