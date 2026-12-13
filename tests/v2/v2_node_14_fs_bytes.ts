// node:fs with Buffer data: readFileSync without an encoding, other encodings, write/append of bytes, readSync / writeSync
import * as fs from "node:fs";
import { tmpdir } from "node:os";

const dir = fs.mkdtempSync(tmpdir() + "/v2fsb-");
const f = dir + "/data.bin";
const bytes = Buffer.from([0, 1, 2, 250, 255, 0x68, 0x69]);
fs.writeFileSync(f, bytes);
const back = fs.readFileSync(f);
console.log(Buffer.isBuffer(back), back.length, back.toString("hex"), back.equals(bytes));
console.log(fs.readFileSync(f, "base64"), fs.readFileSync(f, { encoding: "latin1" }).length, fs.readFileSync(f, "hex"));
fs.appendFileSync(f, new Uint8Array([7, 8]));
fs.appendFileSync(f, "é", "latin1");
console.log(fs.readFileSync(f).toString("hex"));
fs.writeFileSync(f, "aGVsbG8gd29ybGQ=", "base64");
console.log(JSON.stringify(fs.readFileSync(f, "utf8")));

const fd = fs.openSync(f, "r+");
const buf = Buffer.alloc(8);
console.log(fs.readSync(fd, buf, 0, 5, 0), JSON.stringify(buf.toString("utf8", 0, 5)));
console.log(fs.readSync(fd, buf, { offset: 2, length: 3, position: 6 }), JSON.stringify(buf.toString("latin1")));
console.log(fs.readSync(fd, buf, 0, 8, 100));
console.log(fs.writeSync(fd, Buffer.from("HELLO"), 0, 5, 0), fs.writeSync(fd, "!", 11), fs.writeSync(fd, new Uint8Array([0x3f]), 0, 1, 12));
fs.closeSync(fd);
console.log(JSON.stringify(fs.readFileSync(f, "utf8")));
const big = Buffer.alloc(200000, 0x61);
fs.writeFileSync(f, big);
const rb = fs.readFileSync(f);
console.log(rb.length, rb[0], rb[199999]);
try {
  fs.readFileSync(f, "nope" as BufferEncoding);
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message);
}
try {
  const fd2 = fs.openSync(f, "r");
  fs.readSync(fd2, Buffer.alloc(4), 5, 1, 0);
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message);
}
fs.rmSync(dir, { recursive: true, force: true });
