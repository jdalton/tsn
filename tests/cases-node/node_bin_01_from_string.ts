// Buffer.from(string, encoding): utf8, hex, base64, base64url, latin1, ascii, utf16le
const texts = ["", "hello", "héllo wörld", "日本語", "emoji 😀"];
for (const t of texts) {
  const b = Buffer.from(t);
  console.log(b.length, b.toString("hex"), b.toString() === t, Buffer.from(t, "utf8").equals(b), Buffer.from(t, "utf-8").length);
}
// hex: case-insensitive; stops at a non-hex character; a lone trailing digit is dropped
console.log(Buffer.from("00ff7F80", "hex").join(","), Buffer.from("ABCDEF", "hex").join(","), Buffer.from("abc", "hex").join(","), Buffer.from("zz", "hex").length, Buffer.from("12zz34", "hex").join(","), Buffer.from("", "hex").length);
// base64: padding optional, whitespace and other characters are skipped, the url alphabet is recognized too, stops at =
console.log(Buffer.from("aGVsbG8=", "base64").toString(), Buffer.from("aGVsbG8", "base64").toString(), Buffer.from("aGVs bG8=\n", "base64").toString(), Buffer.from("a", "base64").length, Buffer.from("aG", "base64").join(","));
console.log(Buffer.from("+/8=", "base64").join(","), Buffer.from("-_8=", "base64").join(","), Buffer.from("-_8", "base64url").join(","), Buffer.from("aGk=aGk=", "base64").toString(), Buffer.from("a*G*k", "base64").toString());
// latin1 / binary: each character takes the low 8 bits; ascii encoding behaves like latin1
console.log(Buffer.from("héllo", "latin1").join(","), Buffer.from("héllo", "binary").join(","), Buffer.from("héllo", "ascii").join(","), Buffer.from("€", "latin1").join(","), Buffer.from("😀", "latin1").join(","));
// utf16le / ucs2
console.log(Buffer.from("hé", "utf16le").join(","), Buffer.from("😀", "utf16le").join(","), Buffer.from("ab", "ucs2").join(","), Buffer.from("ab", "UCS-2" as BufferEncoding).length, Buffer.from("x", "UTF16LE" as BufferEncoding).join(","));
// Encoding names are case-insensitive
console.log(Buffer.from("ff", "HEX" as BufferEncoding).join(","), Buffer.from("é", "UTF8" as BufferEncoding).length, Buffer.from("aGk=", "Base64" as BufferEncoding).toString());
// Lone surrogate code unit
console.log(Buffer.from("a\ud800b").join(","), Buffer.from("\udc00", "utf16le").join(","));
// Unknown encoding
try {
  Buffer.from("abc", "nope" as BufferEncoding);
} catch (e) {
  console.log(e instanceof TypeError, (e as Error).name, (e as Error).message);
}
console.log(typeof Buffer.from("x"), Buffer.from("x") instanceof Buffer, Buffer.from("x") instanceof Uint8Array, Buffer.isBuffer(Buffer.from("x")));
