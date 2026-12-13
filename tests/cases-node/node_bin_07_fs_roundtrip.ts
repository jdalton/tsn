// Read/write binary files: writeFileSync / appendFileSync take bytes, readFileSync returns a Buffer when no encoding is given
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-fs-"));
const file = path.join(dir, "data.bin");
// All 256 byte values round-trip unchanged
const all = new Uint8Array(256);
for (let i = 0; i < 256; i++) all[i] = i;
fs.writeFileSync(file, all);
const back = fs.readFileSync(file);
console.log(back.length, back instanceof Buffer, Buffer.isBuffer(back), back.equals(all), back[0], back[128], back[255], fs.statSync(file).size);
// Append
fs.appendFileSync(file, Buffer.from("tail"));
fs.appendFileSync(file, new Uint8Array([1, 2]));
const more = fs.readFileSync(file);
console.log(more.length, more.subarray(256, 260).toString(), more[260], more[261]);
// Overwrite; write empty
fs.writeFileSync(file, new Uint8Array(0));
console.log(fs.readFileSync(file).length, fs.statSync(file).size);
// Write various views: what's written is the slice it sees
const base = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80]);
fs.writeFileSync(file, base.subarray(2, 5));
console.log(fs.readFileSync(file).join(","));
fs.writeFileSync(file, new Uint16Array([0x4241, 0x4443]));
console.log(fs.readFileSync(file).toString(), fs.readFileSync(file).length);
fs.writeFileSync(file, new DataView(base.buffer, 6));
console.log(fs.readFileSync(file).join(","));
fs.writeFileSync(file, Buffer.from("via buffer"));
console.log(fs.readFileSync(file).toString(), fs.readFileSync(file, "utf8"));
// With options
fs.writeFileSync(file, Buffer.from("AAAA"), { flag: "w" });
fs.writeFileSync(file, Buffer.from("BB"), { flag: "a" });
fs.appendFileSync(file, new Uint8Array([67]), { mode: 0o600 });
console.log(fs.readFileSync(file).toString());
// Read a text file as bytes: you can see the UTF-8 bytes and newlines
fs.writeFileSync(file, "héllo\nwörld\n");
const raw = fs.readFileSync(file);
console.log(raw.length, raw.indexOf(10), raw.toString("hex"), raw.toString().split("\n").length);
// Invalid UTF-8 file: reading as bytes is unchanged; reading as text turns the broken parts into U+FFFD
fs.writeFileSync(file, new Uint8Array([0x61, 0xff, 0x62, 0xc3]));
console.log(fs.readFileSync(file).join(","), fs.readFileSync(file, "utf8").length, Buffer.from(fs.readFileSync(file, "utf8")).toString("hex"));
// A larger file
const big = Buffer.alloc(200000);
for (let i = 0; i < big.length; i += 997) big[i] = i & 0xff;
fs.writeFileSync(file, big);
const bigBack = fs.readFileSync(file);
console.log(bigBack.length, bigBack.equals(big), bigBack[997 * 3], bigBack.readUInt8(199400));
// Errors
try {
  fs.readFileSync(path.join(dir, "missing.bin"));
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.code, err.syscall, err.message.replace(dir, "<dir>"));
}
try {
  fs.writeFileSync(path.join(dir, "no", "such", "x.bin"), new Uint8Array(1));
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
try {
  fs.readFileSync(dir);
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
fs.rmSync(dir, { recursive: true });
console.log(fs.existsSync(dir));
