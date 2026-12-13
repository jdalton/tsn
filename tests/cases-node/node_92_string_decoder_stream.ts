// StringDecoder used in a "read a file in chunks and assemble lines" scenario: chunk boundaries falling inside multi-byte characters must still reassemble correctly.
// Same scenario as pi's jsonl / exec: feed a text with Chinese and emoji in uneven chunks, then split it into lines.
import { StringDecoder } from "node:string_decoder";

const text = "第一行：普通\n第二行：甲😀乙\n第三行：abc\n第四行：末尾没有换行";

const bytes = Buffer.from(text);
console.log("总字节 " + String(bytes.length));

// For various chunk sizes, reassembling yields the original text
const sizes: number[] = [1, 2, 3, 5, 7, 13, 64];
for (const size of sizes) {
  const d = new StringDecoder("utf8");
  let out = "";
  let chunks = 0;
  for (let i = 0; i < bytes.length; i = i + size) {
    const stop = i + size < bytes.length ? i + size : bytes.length;
    const part = d.write(bytes.slice(i, stop));
    if (part.length > 0) chunks = chunks + 1;
    out += part;
  }
  out += d.end();
  console.log("块 " + String(size) + "：相等 " + String(out === text) + "，有输出的块 " + String(chunks) + "，行数 " + String(out.split("\n").length));
}

// Assemble by line: chunk boundaries in the middle of a line don't matter
function linesFromChunks(size: number): string[] {
  const d = new StringDecoder("utf8");
  const lines: string[] = [];
  let buf = "";
  for (let i = 0; i < bytes.length; i = i + size) {
    const stop = i + size < bytes.length ? i + size : bytes.length;
    buf += d.write(bytes.slice(i, stop));
    let at = buf.indexOf("\n");
    while (at !== -1) {
      lines.push(buf.slice(0, at));
      buf = buf.slice(at + 1);
      at = buf.indexOf("\n");
    }
  }
  buf += d.end();
  if (buf.length > 0) lines.push(buf);
  return lines;
}

for (const size of sizes) {
  const lines = linesFromChunks(size);
  console.log("块 " + String(size) + " 行 [" + lines.join(" / ") + "]");
}

// Three decoders each decoding one stream (pretending stdout / stderr / file), independent of each other
const outD = new StringDecoder("utf8");
const errD = new StringDecoder("utf8");
const fileD = new StringDecoder("utf8");
console.log("三路 [" + outD.write(Buffer.from("标准")) + "][" + errD.write(Buffer.from("错误")) + "][" + fileD.write(Buffer.from("文件")) + "]");
// Deliberately make stdout's characters span chunks
const zh = Buffer.from("输出");
console.log("跨块 [" + outD.write(zh.slice(0, 1)) + "][" + outD.write(zh.slice(1)) + "]");
