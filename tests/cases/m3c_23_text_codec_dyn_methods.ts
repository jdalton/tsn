// TextEncoder / TextDecoder made through globalThis as any, their methods read as values and bound (openai's internal/utils/bytes.ts).
let enc_: (s: string) => Uint8Array;
let dec_: (b: Uint8Array) => string;

function encode(s: string): Uint8Array {
  let e;
  return (enc_ ?? ((e = new (globalThis as any).TextEncoder()), (enc_ = e.encode.bind(e))))(s);
}
function decode(b: Uint8Array): string {
  let d;
  return (dec_ ?? ((d = new (globalThis as any).TextDecoder()), (dec_ = d.decode.bind(d))))(b);
}

const bytes = encode("héllo 你好");
console.log(bytes.length, bytes[1], decode(bytes), decode(encode("")).length);
