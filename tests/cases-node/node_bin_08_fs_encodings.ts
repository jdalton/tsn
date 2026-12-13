// Use encodings other than utf8 when reading/writing files: hex, base64, latin1 ...
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-bin-enc-"));
const file = path.join(dir, "f");
fs.writeFileSync(file, Buffer.from([0, 1, 0xfe, 0xff, 0x68, 0x69]));
console.log(fs.readFileSync(file, "hex"), fs.readFileSync(file, "base64"), fs.readFileSync(file, "base64url"), fs.readFileSync(file, "latin1").length, fs.readFileSync(file, "binary").length, fs.readFileSync(file, { encoding: "hex" }), fs.readFileSync(file, { encoding: "base64", flag: "r" }));
console.log(fs.readFileSync(file, "ascii").length, fs.readFileSync(file, "utf16le").length, fs.readFileSync(file, "ucs2").length);
// When writing, convert the string to bytes according to the encoding
fs.writeFileSync(file, "68656c6c6f", "hex");
console.log(fs.readFileSync(file, "utf8"));
fs.writeFileSync(file, "d29ybGQ=", "base64");
console.log(fs.readFileSync(file, "utf8"));
fs.writeFileSync(file, "héllo", "latin1");
console.log(fs.readFileSync(file).join(","), fs.readFileSync(file, "latin1"));
fs.writeFileSync(file, "hi", { encoding: "utf16le" });
console.log(fs.readFileSync(file).join(","), fs.readFileSync(file, "utf16le"));
fs.appendFileSync(file, "21", "hex");
fs.appendFileSync(file, "IQ==", { encoding: "base64" });
console.log(fs.readFileSync(file).join(","));
// utf8 is still the same as before
fs.writeFileSync(file, "plain ✓", "utf8");
console.log(fs.readFileSync(file, "utf8"), fs.readFileSync(file, { encoding: "utf-8" }), fs.readFileSync(file).length);
// Convert a binary file to base64 text and back
const original = new Uint8Array(100);
for (let i = 0; i < original.length; i++) original[i] = (i * 37 + 11) & 0xff;
const bin = path.join(dir, "orig.bin");
const txt = path.join(dir, "orig.b64");
fs.writeFileSync(bin, original);
fs.writeFileSync(txt, fs.readFileSync(bin, "base64"));
const restored = Buffer.from(fs.readFileSync(txt, "utf8"), "base64");
console.log(fs.statSync(txt).size, restored.length, restored.equals(original), fs.readFileSync(txt, "utf8").slice(0, 24));
// data: URL
const dataUrl = "data:application/octet-stream;base64," + fs.readFileSync(bin).subarray(0, 9).toString("base64");
console.log(dataUrl, Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64").join(","));
fs.rmSync(dir, { recursive: true });
