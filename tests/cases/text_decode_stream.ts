// TextDecoder.decode with { stream: true }: a multibyte character split across two chunks is held for the next chunk (fflate's strFromU8 / DecodeUTF8).
const d = new TextDecoder();
const b = new TextEncoder().encode('﻿aé日本🎉z');
let out = '';
for (let i = 0; i < b.length; i += 2) out += d.decode(b.subarray(i, i + 2), { stream: true });
out += d.decode();
console.log(JSON.stringify(out), out.length);
console.log(JSON.stringify(d.decode(new Uint8Array([104]), { stream: true })));
console.log(JSON.stringify(d.decode(new Uint8Array([0xe6, 0x97]), { stream: true })), JSON.stringify(d.decode()));
