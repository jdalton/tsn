// Decoding invalid UTF-8: replace bad spots with U+FFFD per spec (re-encoding yields ef bf bd).
const enc = new TextEncoder();
const dec = new TextDecoder();
function show(label: string, bytes: number[]): void {
  const s = dec.decode(new Uint8Array(bytes));
  console.log(label, s.length, enc.encode(s).join(" "));
}
show("lone ff", [0xff]);
show("lone continuation", [0x80]);
show("truncated 2", [0xc3]);
show("bad second", [0xc3, 0x28]);
show("truncated 3", [0xe4, 0xb8]);
show("3 then ascii", [0xe4, 0xb8, 0x41]);
show("surrogate", [0xed, 0xa0, 0x80]);
show("truncated 4", [0xf0, 0x9f, 0x98]);
show("4 plus extra", [0xf0, 0x9f, 0x98, 0x80, 0x80]);
show("overlong 2", [0xc0, 0x80]);
show("overlong 3", [0xe0, 0x80, 0x80]);
show("overlong 4", [0xf0, 0x80, 0x80, 0x80]);
show("too large", [0xf4, 0x90, 0x80, 0x80]);
show("f5", [0xf5, 0x80]);
show("max valid", [0xf4, 0x8f, 0xbf, 0xbf]);
show("between ascii", [0x41, 0xff, 0x42, 0xc3, 0x43]);
show("valid mix", [0x41, 0xc3, 0xa9, 0xe6, 0x97, 0xa5, 0xf0, 0x9f, 0x98, 0x80]);
show("only bom", [0xef, 0xbb, 0xbf]);
show("two boms", [0xef, 0xbb, 0xbf, 0xef, 0xbb, 0xbf]);
show("partial bom", [0xef, 0xbb]);
show("empty", []);
// Cutting a multi-byte character in half: decoding each half independently fails.
const whole = enc.encode("日本");
console.log(dec.decode(whole.subarray(0, 4)).length, dec.decode(whole.subarray(4)).length, dec.decode(whole).length);
// Decoding arbitrary bytes and re-encoding only ever grows the length, never errors.
const noise = new Uint8Array(64);
let x = 12345;
for (let i = 0; i < noise.length; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  noise[i] = (x >> 16) & 0xff;
}
const round = enc.encode(dec.decode(noise));
console.log(round.length, round.length >= noise.length, enc.encode(dec.decode(round)).length === round.length);
