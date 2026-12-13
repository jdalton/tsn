// Hand-written base64 encoding and decoding (on Uint8Array).
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function encode(data: Uint8Array): string {
  let out = "";
  let i = 0;
  for (; i + 2 < data.length; i += 3) {
    const n = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63];
  }
  const rest = data.length - i;
  if (rest === 1) {
    const n = data[i] << 16;
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + "==";
  } else if (rest === 2) {
    const n = (data[i] << 16) | (data[i + 1] << 8);
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + "=";
  }
  return out;
}
function decode(text: string): Uint8Array {
  const lookup = new Int8Array(128).fill(-1);
  for (let i = 0; i < ALPHABET.length; i++) lookup[ALPHABET.charCodeAt(i)] = i;
  let pad = 0;
  if (text.endsWith("==")) pad = 2;
  else if (text.endsWith("=")) pad = 1;
  const out = new Uint8Array((text.length / 4) * 3 - pad);
  let o = 0;
  for (let i = 0; i < text.length; i += 4) {
    let n = 0;
    for (let j = 0; j < 4; j++) {
      const c = text.charCodeAt(i + j);
      const v = c === 61 ? 0 : lookup[c];
      n = (n << 6) | v;
    }
    if (o < out.length) out[o++] = (n >> 16) & 0xff;
    if (o < out.length) out[o++] = (n >> 8) & 0xff;
    if (o < out.length) out[o++] = n & 0xff;
  }
  return out;
}
const enc = new TextEncoder();
const dec = new TextDecoder();
for (const s of ["", "f", "fo", "foo", "foob", "fooba", "foobar", "Hello, World!", "base64 编码"]) {
  const e = encode(enc.encode(s));
  const d = dec.decode(decode(e));
  console.log(e, d === s, decode(e).length);
}
const all = new Uint8Array(256);
for (let i = 0; i < 256; i++) all[i] = i;
const e = encode(all);
console.log(e.length, e.slice(0, 32), e.slice(-12));
const d = decode(e);
console.log(d.length, d.every((v, i) => v === i), d[0], d[255]);
console.log(encode(new Uint8Array([0xfb, 0xff])), encode(new Uint8Array([0, 0, 0])), decode("AAAA").join(","));
