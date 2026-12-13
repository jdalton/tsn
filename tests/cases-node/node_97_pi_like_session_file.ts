// Use four modules together like pi: write a JSONL file with Chinese and emoji in a temp directory,
// read it back in uneven chunks (StringDecoder reassembles multi-byte characters), parse line by line, and finally compute the sha256 checksum of the whole content.
// Paths use path.join / path.dirname / path.basename; the temp directory uses os.tmpdir / os.homedir.
import { join, dirname, basename, extname } from "node:path";
import { tmpdir, homedir, EOL } from "node:os";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { StringDecoder } from "node:string_decoder";
import { writeFileSync, readFileSync, mkdirSync, rmSync, existsSync } from "node:fs";

const base = join(tmpdir(), "pi-like-" + randomBytes(4).toString("hex"));
const nested = join(base, "sessions", "2026");
mkdirSync(nested, { recursive: true });
const file = join(nested, "session-甲.jsonl");
console.log("临时根目录在 tmpdir 下 " + String(base.startsWith(tmpdir())));
console.log("文件名 " + basename(file) + " 扩展名 " + extname(file) + " 上级 " + basename(dirname(file)));
console.log("homedir 非空 " + String(homedir().length > 0));

const lines: string[] = [];
for (let i = 0; i < 6; i++) {
  lines.push("{\"i\":" + String(i) + ",\"text\":\"第" + String(i) + "行：内容😀\"}");
}
const content = lines.join(EOL) + EOL;
writeFileSync(file, content, "utf8");
console.log("写了 " + String(Buffer.byteLength(content)) + " 字节");

// Read back in 1..7-byte chunks and reassemble with StringDecoder
const bytes = readFileSync(file);
for (const size of [1, 3, 5, 7]) {
  const decoder = new StringDecoder("utf8");
  let text = "";
  for (let at = 0; at < bytes.length; at = at + size) {
    const stop = at + size < bytes.length ? at + size : bytes.length;
    text += decoder.write(bytes.slice(at, stop));
  }
  text += decoder.end();
  console.log("块 " + String(size) + " 拼回来相等 " + String(text === content) + " 行数 " + String(text.split(EOL).length));
}

// Line-by-line parsing + checksum
const text = readFileSync(file, "utf8");
const parsed: string[] = [];
for (const line of text.split(EOL)) {
  if (line.length === 0) continue;
  parsed.push(line.slice(0, 20));
}
console.log("解析出 " + String(parsed.length) + " 行，第一行 [" + parsed[0] + "]，最后一行 [" + parsed[parsed.length - 1] + "]");

const sha = createHash("sha256").update(text, "utf8").digest("hex");
const md5 = createHash("md5").update(text).digest("hex");
console.log("sha256 " + sha);
console.log("md5    " + md5);
console.log("sha256 和再算一次一样 " + String(sha === createHash("sha256").update(text, "utf8").digest("hex")));

// Put a UUID in the file name (this is how pi's session file name works)
const id = randomUUID();
const idFile = join(nested, id + ".jsonl");
writeFileSync(idFile, "{}", "utf8");
console.log("uuid 文件名长度 " + String(basename(idFile).length) + " 存在 " + String(existsSync(idFile)));
console.log("uuid 形状 " + String(id.length === 36) + " " + String(id.split("-").length === 5));

// Wrap up: delete the whole temp directory
rmSync(base, { recursive: true, force: true });
console.log("收尾后还在 " + String(existsSync(base)));
