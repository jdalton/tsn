// StringDecoder (node:string_decoder): multi-byte UTF-8 characters split across two chunks must be reassembled correctly.
// Coverage: Chinese/emoji at every split point, invalid continuation bytes, empty chunks, replacement character on end, utf16le/base64/single-byte encodings.
import { StringDecoder } from "node:string_decoder";

function hexBuf(bytes: number[]): Buffer {
  return Buffer.from(bytes);
}

// Split a Buffer into two chunks at k, feed them in, and print the results of two writes and end.
function splitCase(label: string, bytes: number[], k: number): void {
  const d = new StringDecoder("utf8");
  const a = d.write(hexBuf(bytes.slice(0, k)));
  const b = d.write(hexBuf(bytes.slice(k)));
  const c = d.end();
  console.log(label + " 切在 " + String(k) + " [" + a + "|" + b + "|" + c + "]");
}

const cases: string[] = ["中文", "aé中😀z", "", "你好世界", "\u00ff\u07ff\uffff"];
for (const text of cases) {
  const bytes: number[] = [];
  const buf = Buffer.from(text);
  for (let i = 0; i < buf.length; i++) bytes.push(buf[i]);
  console.log("样本 [" + text + "] 共 " + String(bytes.length) + " 字节");
  for (let k = 0; k <= bytes.length; k++) splitCase("  ", bytes, k);
}

// Feed a four-byte character byte by byte: the first three writes return empty strings, and the character appears only on the last byte.
const d4 = new StringDecoder("utf8");
const emoji: number[] = [0xf0, 0x9f, 0x98, 0x80];
for (const b of emoji) console.log("逐字节 [" + d4.write(hexBuf([b])) + "]");
console.log("逐字节 end [" + d4.end() + "]");

// end with only half a character: append a replacement character
const dHalf = new StringDecoder("utf8");
console.log("半个字符 [" + dHalf.write(hexBuf([0xe4, 0xb8])) + "]", "end [" + dHalf.end() + "]");
const dHalf2 = new StringDecoder("utf8");
console.log("半个字符 write 空 end [" + dHalf2.write(hexBuf([0xf0])) + dHalf2.end() + "]");

// A lead byte not followed by a continuation byte: the replacement character invalidates what was buffered before
const dBad = new StringDecoder("utf8");
console.log("坏的续字节 [" + dBad.write(hexBuf([0xe4, 0xb8])) + "][" + dBad.write(hexBuf([0x41])) + "][" + dBad.end() + "]");
const dBad4 = new StringDecoder("utf8");
console.log("四字节坏中间 [" + dBad4.write(hexBuf([0xf0, 0x9f])) + "][" + dBad4.write(hexBuf([0x41, 0x42])) + "]");

// Empty chunk: write returns an empty string and does not affect buffered bytes
const dEmpty = new StringDecoder("utf8");
console.log("空块 [" + dEmpty.write(hexBuf([0xe4])) + "][" + dEmpty.write(hexBuf([])) + "][" + dEmpty.write(hexBuf([0xb8, 0xad])) + "][" + dEmpty.end() + "]");

// end with an argument (the final chunk)
const dEnd = new StringDecoder("utf8");
console.log("end 带块 [" + dEnd.write(hexBuf([0xe4])) + "][" + dEnd.end(hexBuf([0xb8, 0xad])) + "]");
const dEnd2 = new StringDecoder("utf8");
console.log("end 空块 [" + dEnd2.end(hexBuf([])) + "]");

// Encoding names: case, aliases, defaults (all constructible, with identical decode results)
const names: BufferEncoding[] = ["utf8", "utf-8", "utf16le", "ucs2", "latin1", "binary", "ascii", "base64", "hex"];
const sample = hexBuf([0x41, 0x42, 0x43]);
for (const name of names) {
  const d = new StringDecoder(name);
  console.log("编码 " + name + " [" + d.write(sample) + "]");
}
const dDef = new StringDecoder();
console.log("默认编码 [" + dDef.write(sample) + "]");

// latin1 / ascii / hex: single-byte encodings pass straight through
const dLatin = new StringDecoder("latin1");
console.log("latin1 [" + dLatin.write(hexBuf([0x41, 0xe9, 0xff])) + "][" + dLatin.end() + "]");
const dHex = new StringDecoder("hex");
console.log("hex [" + dHex.write(hexBuf([0xde, 0xad, 0xbe, 0xef])) + "]");
const dAscii = new StringDecoder("ascii");
console.log("ascii [" + dAscii.write(hexBuf([0x41, 0x42])) + "]");

// base64: groups of three bytes; when split, it waits for the next chunk
const dB64 = new StringDecoder("base64");
const b64bytes: number[] = [1, 2, 3, 4, 5, 6, 7];
for (let k = 1; k <= b64bytes.length; k++) {
  console.log("base64 切 " + String(k) + " [" + dB64.write(hexBuf(b64bytes.slice(k - 1, k))) + "]");
}
console.log("base64 end [" + dB64.end() + "]");

// utf16le: half a surrogate pair (the high surrogate) waits for the next two bytes
const d16 = new StringDecoder("utf16le");
const pair: number[] = [0x41, 0x00, 0x3d, 0xd8, 0x00, 0xde];
console.log("utf16le [" + d16.write(hexBuf(pair.slice(0, 4))) + "][" + d16.write(hexBuf(pair.slice(4))) + "]");
const d16odd = new StringDecoder("utf16le");
console.log("utf16le 奇数 [" + d16odd.write(hexBuf([0x41, 0x00, 0x42])) + "][" + d16odd.write(hexBuf([0x00])) + "]");
const d16end = new StringDecoder("utf16le");
console.log("utf16le end 补齐 [" + d16end.write(hexBuf([0x41, 0x00, 0x42])) + "][" + d16end.end() + "]");

// A file read in 7-byte chunks: the pieces must equal a single whole-chunk decode
const whole = "行 1: 甲\n行 2: 乙😀\n";
const wholeBuf = Buffer.from(whole);
const dChunk = new StringDecoder("utf8");
let joined = "";
for (let i = 0; i < wholeBuf.length; i = i + 7) {
  const stop = i + 7 < wholeBuf.length ? i + 7 : wholeBuf.length;
  joined += dChunk.write(wholeBuf.slice(i, stop));
}
joined += dChunk.end();
console.log("分块拼回来相等 " + String(joined === whole) + " 行数 " + String(joined.split("\n").length));

// Writing can continue after end (in Node, end only drains the buffered bytes; the decoder is still usable)
const dAgain = new StringDecoder("utf8");
dAgain.write(hexBuf([0xe4]));
console.log("end 之后继续 [" + dAgain.end() + "][" + dAgain.write(hexBuf([0xb8, 0xad])) + "]");

// The decoder remains usable after end() (the buffered half character was drained at end)
const dReuse = new StringDecoder("utf8");
console.log("再用 1 [" + dReuse.write(hexBuf([0xe4])) + "][" + dReuse.end() + "][" + dReuse.end() + "]");
console.log("再用 2 [" + dReuse.write(hexBuf([0xb8, 0xad])) + "][" + dReuse.write(hexBuf([0xe4, 0xb8, 0xad])) + "]");

const dReuse16 = new StringDecoder("utf16le");
console.log("utf16le 再用 [" + dReuse16.write(hexBuf([0x41, 0x00, 0x42])) + "][" + dReuse16.end() + "][" + dReuse16.write(hexBuf([0x00])) + "]");

const dReuseB64 = new StringDecoder("base64");
console.log("base64 再用 [" + dReuseB64.write(hexBuf([1, 2, 3, 4])) + "][" + dReuseB64.end() + "][" + dReuseB64.write(hexBuf([5, 6, 7])) + "]");

// write receiving a string: returns it unchanged
const dStr = new StringDecoder("utf8");
console.log("字符串 [" + dStr.write("abc") + "][" + dStr.end("de") + "]");

// end with only one high surrogate in utf16le: what remains is the lone high surrogate
const dHigh = new StringDecoder("utf16le");
const highOut = dHigh.write(hexBuf([0x41, 0x00, 0x3d, 0xd8]));
const highEnd = dHigh.end();
console.log("utf16le 高代理 [" + highOut + "] 长度 " + String(highEnd.length) + " 码元 " + String(highEnd.charCodeAt(0)));

// end for single-byte encodings produces nothing extra
const dSimpleEnd = new StringDecoder("ascii");
console.log("ascii end [" + dSimpleEnd.write(hexBuf([0x41])) + "][" + dSimpleEnd.end() + "]");
