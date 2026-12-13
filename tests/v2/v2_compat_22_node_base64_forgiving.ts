// Buffer.from(text, "base64") of text that is not base64 (iconv-lite's "base64" codec is fed any string): characters outside
// the alphabet are skipped, also non-ASCII ones; decoding stops at the first '='; both alphabets are read.
const inputs = [
  "aGVsbG8gd29ybGQ=", "aGVsbG8gd29ybGQ", "aGVs bG8g\nd29y\tbGQ=", "aGVsbG8=d29ybGQ=", "a", "ab", "abc", "abcd", "abcde", "=abcd", "ab=cd", "ab==cd", "abc=d",
  "こんにちは世界 alpha カタカナ", "alpha beta こ gamma", "日本語 server 漢字 timeout 東京", "全角ＡＢＣ retry", "a-b_c+d/e", "a.b,c!d?e", "ab\u0000cd", "abécd", "abŁcd", "😀abcd",
  "", "====", "a===", "YQ==YQ==", "YWJj\r\nZGVm", "YWJjZGVm====", "Y W J j", "*YWJj*", "é", "ééé", "aé", "aéb", "aébc", "aébcd",
];
for (const s of inputs) {
  const b = Buffer.from(s, "base64");
  console.log(JSON.stringify(s), b.length, b.toString("hex"), Buffer.byteLength(s, "base64"), Buffer.from(s, "base64url").toString("hex"));
}
const w = Buffer.alloc(8, 0x2e);
console.log(w.write("aGVsbG8gd29ybGQ=", "base64"), w.toString("latin1"), w.write("こYQこ==", 1, "base64"), w.toString("latin1"));
console.log(Buffer.from("日本語 server 漢字", "base64").toString("base64"), Buffer.from("a b c d e f", "base64").toString("base64"));
