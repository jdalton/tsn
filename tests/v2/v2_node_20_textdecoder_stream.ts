// TextDecoder.decode(chunk, { stream: true }): characters split across chunks, the BOM only at the start of the stream, a final
// flush (incomplete → U+FFFD, or a TypeError when fatal), utf-16le split surrogates, and a decoder reused after a flush.
const enc = new TextEncoder();
const bytes = enc.encode("﻿hé€😀 end");
function chunked(label: string, data: Uint8Array, size: number, opts?: { fatal?: boolean; ignoreBOM?: boolean }): string {
  const d = new TextDecoder(label, opts);
  let out = "";
  for (let i = 0; i < data.length; i += size) out += d.decode(data.subarray(i, i + size), { stream: true });
  return out + d.decode();
}
for (const size of [1, 2, 3, 5]) console.log(size, JSON.stringify(chunked("utf-8", bytes, size)));
console.log("ignoreBOM", JSON.stringify(chunked("utf-8", bytes, 1, { ignoreBOM: true })));

const d = new TextDecoder();
console.log(JSON.stringify(d.decode(new Uint8Array([0xe2, 0x82]), { stream: true })), JSON.stringify(d.decode()));
console.log(JSON.stringify(d.decode(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))));
const f = new TextDecoder("utf-8", { fatal: true });
f.decode(new Uint8Array([0xf0, 0x9f]), { stream: true });
try {
  f.decode();
} catch (e) {
  console.log((e as Error).name, (e as NodeJS.ErrnoException).code);
}
console.log(JSON.stringify(f.decode(new Uint8Array([0x68, 0x69]))));

const u16 = new Uint8Array([0x3d, 0xd8, 0x00, 0xde, 0x41, 0x00]);  // 😀 A
for (const size of [1, 2, 3]) console.log("u16", size, JSON.stringify(chunked("utf-16le", u16, size)));
console.log("latin1", JSON.stringify(chunked("latin1", new Uint8Array([0x63, 0x61, 0x66, 0xe9]), 1)));
