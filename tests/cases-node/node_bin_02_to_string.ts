// buf.toString(encoding, start, end)
const b = Buffer.from("héllo wörld ✓");
console.log(b.toString(), b.toString("utf8"), b.toString("utf-8") === b.toString());
console.log(b.toString("hex"), b.toString("base64"), b.toString("base64url"));
console.log(b.toString("latin1").length, b.toString("binary").length, b.toString("ascii").length, b.length);
console.log(Buffer.from([104, 105]).toString("ascii"), Buffer.from([0xe8, 0x68]).toString("ascii") === "hh", Buffer.from([104, 0xe9]).toString("latin1") === "hé");
console.log(Buffer.from([104, 0, 233, 0]).toString("utf16le"), Buffer.from([0x3d, 0xd8, 0x00, 0xde]).toString("utf16le"), Buffer.from([65, 0, 66]).toString("ucs2"));
// start/end: clamped into range, decimals dropped, empty string when start >= end
const h = Buffer.from("hello world");
console.log(h.toString("utf8", 6), h.toString("utf8", 0, 5), h.toString("utf8", -3, 2), h.toString("utf8", 3, 100), h.toString("utf8", 5, 2) === "", h.toString(undefined, 1, 3), h.toString("hex", 1, 3), h.toString("utf8", 1.7, 3.9), h.toString("utf8", NaN, 3), h.toString("utf8", 11) === "", h.toString("utf8", 100) === "");
// The three base64 remainders
for (const n of [0, 1, 2, 3, 4, 5, 6]) console.log(n, Buffer.alloc(n, 0xfb).toString("base64"), Buffer.alloc(n, 0xfb).toString("base64url"), Buffer.alloc(n, 0x41).toString("hex"));
// Invalid UTF-8: replaced with U+FFFD; BOM is kept
console.log(Buffer.from([0xff, 0x41]).toString().length, Buffer.from([0xe4, 0xb8]).toString().length, Buffer.from([0xed, 0xa0, 0x80]).toString().length, Buffer.from([0xef, 0xbb, 0xbf, 0x41]).toString().length);
console.log(Buffer.from(Buffer.from([0xff, 0x41]).toString()).toString("hex"));
// Split a multi-byte character
const jp = Buffer.from("日本語");
console.log(jp.toString("utf8", 0, 3), jp.toString("utf8", 3), jp.toString("utf8", 0, 4).length, jp.toString("utf8", 1, 3).length);
// String(), template literals, and concatenation all decode as utf8; the same when used as a Uint8Array
const u: Uint8Array = Buffer.from("as bytes");
console.log(String(b), `${h}`, h + "!", String(u), u.toString(), `${u}`);
console.log(String(new Uint8Array(Buffer.from("hi"))), new Uint8Array(Buffer.from("hi")).toString());
try {
  h.toString("bogus" as BufferEncoding);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
// Round-trip
for (const encName of ["hex", "base64", "base64url", "latin1", "utf16le"]) {
  const e = encName as BufferEncoding;
  const src = Buffer.from([0, 1, 127, 128, 255, 10, 13, 65, 66, 67]);
  console.log(encName, Buffer.from(src.toString(e), e).equals(src));
}
