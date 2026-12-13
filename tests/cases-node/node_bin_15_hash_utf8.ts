// createHash: strings are hashed by their UTF-8 bytes (including non-ASCII), matching the result of encoding to bytes yourself then converting to hex
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}
console.log(sha256(""));
console.log(sha256("abc"));
console.log(sha256("héllo wörld"));
console.log(sha256("日本語のテキスト"));
console.log(sha256("emoji 😀🎉"));
console.log(createHash("md5").update("café").digest("hex"), createHash("sha1").update("naïve").digest("base64"));
// Feeding in several times is the same as feeding all at once
const h = createHash("sha256");
h.update("héllo ");
h.update("wörld");
console.log(h.digest("hex") === sha256("héllo wörld"));
// Digest of file contents: read via Buffer then recover the same bytes by a means other than latin1
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-hash-"));
const file = path.join(dir, "t.txt");
fs.writeFileSync(file, "文件里的内容\nline 2\n");
const text = fs.readFileSync(file, "utf8");
const raw = fs.readFileSync(file);
console.log(sha256(text), raw.length, Buffer.byteLength(text) === raw.length, raw.toString() === text);
// The digest's hex converted back to bytes
const digest = Buffer.from(sha256("abc"), "hex");
console.log(digest.length, digest[0], digest[31], digest.toString("base64"), digest.subarray(0, 4).readUInt32BE(0));
fs.rmSync(dir, { recursive: true });
