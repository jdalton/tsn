// TextEncoder / TextDecoder: UTF-8 encode/decode round-trip.
const enc = new TextEncoder();
const dec = new TextDecoder();
const samples = ["", "plain ascii", "café", "naïve façade", "Ελληνικά", "русский", "日本語のテキスト", "한국어", "emoji 😀🎉", "math ∑∫√", "mixed: aé日😀z", "tab\there\nnewline", "nul\u0000inside"];
for (const s of samples) {
  const bytes = enc.encode(s);
  const back = dec.decode(bytes);
  console.log(bytes.length, back === s, bytes.subarray(0, 6).join(" "));
}
console.log(enc.encoding, dec.encoding, dec.fatal, dec.ignoreBOM);
// How many bytes each character takes.
function widths(s: string): string {
  const bytes = enc.encode(s);
  let out = "";
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i];
    const w = b < 0x80 ? 1 : b < 0xe0 ? 2 : b < 0xf0 ? 3 : 4;
    out += w;
    i += w;
  }
  return out;
}
console.log(widths("aé日😀"), widths("abc"), widths("€£¥"));
// Decoding a portion.
const hello = enc.encode("héllo wörld");
console.log(dec.decode(hello.subarray(0, 6)), dec.decode(hello.subarray(7)), dec.decode(hello.slice(0, 1)));
// Decoding ArrayBuffer, DataView, and other typed arrays.
const ab = enc.encode("buffer!!").buffer;
console.log(dec.decode(ab), dec.decode(new DataView(ab, 2, 4)), dec.decode(new Uint16Array(ab, 0, 2)), dec.decode().length, dec.decode(new Uint8Array(0)) === "");
// BOM: removed by default, kept with ignoreBOM.
const withBom = new Uint8Array([0xef, 0xbb, 0xbf, 0x68, 0x69]);
console.log(dec.decode(withBom), dec.decode(withBom).length, new TextDecoder("utf-8", { ignoreBOM: true }).decode(withBom).length, new TextDecoder("utf8").decode(withBom).length, new TextDecoder(" UTF-8 ").decode(withBom));
// Encoding a lone surrogate code unit: replaced with the three bytes of U+FFFD.
console.log(enc.encode("a\ud800b").join(" "), enc.encode("\udc00").join(" "), enc.encode("😀").join(" "));
console.log(enc.encode().length, enc.encode("").length);
// A very long string.
let long = "";
for (let i = 0; i < 200; i++) long += "数据" + i + ";";
const lb = enc.encode(long);
console.log(lb.length, dec.decode(lb) === long, dec.decode(lb.subarray(0, 12)));
