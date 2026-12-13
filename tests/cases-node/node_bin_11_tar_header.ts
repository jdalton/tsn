// tar file header: 512-byte blocks, name, octal size and checksum; write a small archive and read it back
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const BLOCK = 512;
const enc = new TextEncoder();
const dec = new TextDecoder();
function writeField(block: Uint8Array, offset: number, length: number, text: string): void {
  const bytes = enc.encode(text);
  block.set(bytes.subarray(0, length), offset);
}
function octal(value: number, width: number): string {
  return value.toString(8).padStart(width - 1, "0") + "\0";
}
function header(name: string, size: number): Uint8Array {
  const h = new Uint8Array(BLOCK);
  writeField(h, 0, 100, name);
  writeField(h, 100, 8, octal(0o644, 8));
  writeField(h, 108, 8, octal(0, 8));
  writeField(h, 116, 8, octal(0, 8));
  writeField(h, 124, 12, octal(size, 12));
  writeField(h, 136, 12, octal(0, 12));
  h.fill(0x20, 148, 156);
  h[156] = 0x30;
  writeField(h, 257, 6, "ustar\0");
  writeField(h, 263, 2, "00");
  let sum = 0;
  for (const b of h) sum += b;
  writeField(h, 148, 8, sum.toString(8).padStart(6, "0") + "\0 ");
  return h;
}
function pack(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const blocks: Uint8Array[] = [];
  for (const f of files) {
    blocks.push(header(f.name, f.data.length));
    const padded = new Uint8Array(Math.ceil(f.data.length / BLOCK) * BLOCK);
    padded.set(f.data);
    blocks.push(padded);
  }
  blocks.push(new Uint8Array(BLOCK * 2));
  return Buffer.concat(blocks);
}
function cstring(block: Uint8Array, offset: number, length: number): string {
  let end = offset;
  while (end < offset + length && block[end] !== 0) end++;
  return dec.decode(block.subarray(offset, end));
}
function list(archive: Uint8Array): string[] {
  const out: string[] = [];
  let pos = 0;
  while (pos + BLOCK <= archive.length) {
    const h = archive.subarray(pos, pos + BLOCK);
    if (h.every((b) => b === 0)) break;
    const name = cstring(h, 0, 100);
    const size = parseInt(cstring(h, 124, 12), 8);
    let sum = 0;
    for (let i = 0; i < BLOCK; i++) sum += i >= 148 && i < 156 ? 0x20 : h[i];
    const ok = sum === parseInt(cstring(h, 148, 8), 8);
    const body = archive.subarray(pos + BLOCK, pos + BLOCK + size);
    out.push(`${name} ${size} ${ok ? "ok" : "BAD"} ${cstring(h, 257, 6)} ${dec.decode(body.subarray(0, 12))}`);
    pos += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return out;
}
const archive = pack([
  { name: "hello.txt", data: enc.encode("hello, tar!\n") },
  { name: "dir/empty", data: new Uint8Array(0) },
  { name: "big.bin", data: new Uint8Array(1000).fill(0x41) },
  { name: "ünï.txt", data: enc.encode("内容") },
]);
console.log(archive.length, archive.length % BLOCK);
for (const line of list(archive)) console.log(line);
// Write to a file and read it back, same result; corrupt one byte and the checksum won't match
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-tar-"));
const file = path.join(dir, "a.tar");
fs.writeFileSync(file, archive);
const loaded = fs.readFileSync(file);
console.log(loaded.length, loaded.equals(archive), list(loaded).length);
loaded[3] ^= 1;
console.log(list(loaded)[0]);
console.log(list(loaded.subarray(BLOCK * 2)).length, list(new Uint8Array(BLOCK)).length);
fs.rmSync(dir, { recursive: true });
