// Split lines by newlines in bytes (like reading jsonl logs): without decoding the whole thing first, multibyte characters on boundaries must not be cut incorrectly
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

function splitLines(data: Uint8Array): Uint8Array[] {
  const lines: Uint8Array[] = [];
  let start = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== 10) continue;
    let end = i;
    if (end > start && data[end - 1] === 13) end--;
    lines.push(data.subarray(start, end));
    start = i + 1;
  }
  if (start < data.length) lines.push(data.subarray(start));
  return lines;
}
class LineBuffer {
  private pending = Buffer.alloc(0);
  lines: string[] = [];
  push(chunk: Uint8Array): void {
    let data = Buffer.concat([this.pending, chunk]);
    while (true) {
      const nl = data.indexOf(10);
      if (nl < 0) break;
      this.lines.push(data.subarray(0, nl).toString());
      data = data.subarray(nl + 1);
    }
    this.pending = data;
  }
  finish(): void {
    if (this.pending.length > 0) this.lines.push(this.pending.toString());
    this.pending = Buffer.alloc(0);
  }
}
const text = "first line\nsecond: héllo\r\n\nfourth 日本語 😀\nno newline at end";
const bytes = Buffer.from(text);
const lines = splitLines(bytes);
const dec = new TextDecoder();
console.log(lines.length, lines.map((l) => l.length).join(","));
for (const l of lines) console.log("[" + dec.decode(l) + "]");
// Feed in chunks: no matter how it's split, the lines are the same
for (const size of [1, 3, 7, 16, 1000]) {
  const lb = new LineBuffer();
  for (let i = 0; i < bytes.length; i += size) lb.push(bytes.subarray(i, i + size));
  lb.finish();
  console.log(size, lb.lines.length, lb.lines.join("|") === text.split("\n").join("|"));
}
// Read from a file
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-lines-"));
const file = path.join(dir, "log.jsonl");
const records = ['{"id":1,"msg":"start"}', '{"id":2,"msg":"值"}', '{"id":3,"msg":"end"}'];
fs.writeFileSync(file, records.join("\n") + "\n");
const fromDisk = splitLines(fs.readFileSync(file));
console.log(fromDisk.length, fromDisk.map((l) => l.length).join(","), dec.decode(fromDisk[1]), Buffer.from(fromDisk[2]).toString());
// Count the bytes per line and the longest line
let longest = 0;
let totalBytes = 0;
for (const l of fromDisk) {
  totalBytes += l.length;
  if (l.length > fromDisk[longest].length) longest = fromDisk.indexOf(l);
}
console.log(totalBytes, longest, fs.statSync(file).size - fromDisk.length);
console.log(splitLines(new Uint8Array(0)).length, splitLines(Buffer.from("\n")).length, splitLines(Buffer.from("\n\n"))[1].length, splitLines(Buffer.from("x")).length);
fs.rmSync(dir, { recursive: true });
